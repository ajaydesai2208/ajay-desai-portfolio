#!/usr/bin/env python3
"""Audit a built portfolio against its loopback production preview."""
import argparse
import base64
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import hashlib
from html.parser import HTMLParser
from http.client import HTTPException
import json
from pathlib import Path
import posixpath
import re
import shutil
import subprocess
import tempfile
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote, urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, build_opener
import xml.etree.ElementTree as ET

PROJECT = Path(__file__).resolve().parents[1]
MIMES = {
    ".avif": "image/avif", ".css": "text/css", ".gif": "image/gif",
    ".glb": "model/gltf-binary", ".html": "text/html", ".ico": "image/x-icon",
    ".jpeg": "image/jpeg", ".jpg": "image/jpeg", ".js": "text/javascript",
    ".mjs": "text/javascript", ".json": "application/json", ".mp4": "video/mp4",
    ".pdf": "application/pdf", ".png": "image/png", ".svg": "image/svg+xml",
    ".txt": "text/plain", ".webm": "video/webm", ".webp": "image/webp",
    ".woff": "font/woff", ".woff2": "font/woff2", ".xml": "application/xml",
}
MIME_ALIASES = {
    ".js": {"application/javascript"}, ".mjs": {"application/javascript"},
    ".xml": {"text/xml"}, ".ico": {"image/vnd.microsoft.icon"},
}
# Contact renders text links. These unused icon fields survive JS minification.
LEGACY_ICONS = {
    "/assets/socials/linkedIn.svg", "/assets/socials/github.svg", "/assets/socials/email.svg",
}
ICON_FIELD = re.compile(r"""(?:"icon"|'icon'|\bicon)\s*:\s*(["'])(/assets/socials/[\w-]+\.svg)\1""")
STRING = re.compile(r"""(["'`])([^"'\x60\r\n]*?)\1""")
CSS_URL = re.compile(r"""url\(\s*['"]?([^\s)'"]+)""")
IMPORT = re.compile(r"""\b(?:import\s*(?:\(\s*)?|from\s*|@import\s*)["']([./][^"']+)["']""")
GLOB = re.compile(r"""import\.meta\.glob\(\s*["']([^"']+)""")
INLINE = re.compile(r"""data:((?:image|audio|video|font)/[\w.+-]+);base64,([\w+/=]+)""")
HTML_BODY = re.compile(rb"^\s*<(?:!doctype\s+html\b|html\b|head\b|body\b)", re.I)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Markup(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.urls = []
        self.social = []
        self.modules = []
        self.canonical = None
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("href", "src", "poster"):
            if attrs.get(key):
                self.urls.append(attrs[key])
        self.urls.extend(srcset(attrs.get("srcset", "")))
        if tag == "script" and attrs.get("type") == "module" and attrs.get("src"):
            self.modules.append(attrs["src"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href")
        meta = attrs.get("property") or attrs.get("name")
        if tag == "meta" and attrs.get("content") and meta in {
            "og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src",
        }:
            self.social.append((meta, attrs["content"]))


def srcset(value):
    return [part.split()[0] for part in value.split(",") if part.strip()]


def paths(text):
    yield from CSS_URL.findall(text)
    for _, value in STRING.findall(text):
        if re.search(r"\s+\d+(?:w|x)(?:,|$)", value):
            yield from srcset(value)
        else:
            yield value


def local_path(value, location, host="", relative=False, vite_preload=False):
    # Filter arbitrary JS literals before URL parsing (including malformed netlocs).
    if not re.fullmatch(r"[^\s{}<>\"'`]+", value) or value.startswith(("data:", "#")):
        return None
    try:
        url = urlsplit(value)
    except ValueError:
        return None
    if url.netloc and url.netloc != host:
        return None
    if url.scheme and url.scheme not in {"https", "http"}:
        return None
    path = unquote(url.path)
    if Path(path).suffix.lower() not in MIMES:
        return None
    if vite_preload and path.startswith("assets/"):
        return "/" + path  # Vite preload dependency table
    if path.startswith("/") or relative or path.startswith(("./", "../")):
        return "/" + posixpath.normpath(posixpath.join(posixpath.dirname(location), path)).lstrip("/")
    return None


def source_graph(project, modules):
    pending = [project / module.lstrip("/") for module in modules if module.startswith("/src/")]
    seen = set()
    while pending:
        file = pending.pop()
        if file in seen or not file.is_file():
            continue
        seen.add(file)
        text = file.read_text()
        yield file.relative_to(project).as_posix(), text
        for name in IMPORT.findall(text):
            base = project / name.lstrip("/") if name.startswith("/") else file.parent / name
            base = base.resolve()
            if not base.is_relative_to(project / "src"):
                continue
            candidates = [base] if base.suffix else [
                base.with_suffix(".js"), base.with_suffix(".jsx"),
                base / "index.js", base / "index.jsx",
            ]
            pending.extend(p for p in candidates if p.suffix in {".js", ".jsx", ".css"} and p.is_file())
        for pattern in GLOB.findall(text):
            directory = (file.parent / posixpath.dirname(pattern)).resolve()
            if directory.is_relative_to(project / "src"):
                pending.extend(directory.glob(posixpath.basename(pattern)))


def dynamic_families(sources, add, errors):
    def extract(source, declaration, pattern):
        block = re.search(declaration + r"\s*=\s*\[(.*?)\];", sources.get(source, ""), re.S)
        values = re.findall(pattern, block[1]) if block else []
        if not values:
            errors.append(f"Could not enumerate asset family from {source}")
        return values

    hero = "src/sections/Hero.jsx"
    for plate in extract(hero, r"const plates", r'\[\s*"([\w-]+)"'):
        add(f"/space/{plate}.webp", hero)
    projects = "src/sections/Projects.jsx"
    slugs = extract(projects, r"const keys", r'"([\w-]+)"')
    add("/space/selene.webp", "src/sections/terminator.js")
    for slug in slugs:
        add(f"/space/voyage-{slug}.webp", projects)
        add(f"/space/voyage-{slug}-result.webp", projects)
        add(f"/space/preview-{slug}.webp", projects)
    dealer = "src/career41/Dealer.jsx"
    state = "src/career41/dealerState.js"
    for layer in extract(dealer, r"const layers", r'"([\w-]+)"'):
        add(f"/space/dealer-{layer}.webp", dealer)
    for vehicle in extract(state, r"const inventory", r'\bid:\s*"([\w-]+)"'):
        add(f"/space/dealer-{vehicle}.webp", state)
    resumes = "src/components/Resumes.jsx"
    for name in re.findall(r'"([\w-]+\.pdf)"', sources.get(resumes, "")):
        add(f"/resumes/{name}", resumes)
    return slugs


def command(*argv):
    result = subprocess.run(argv, capture_output=True, text=True, timeout=60)
    if result.returncode:
        raise ValueError(f"{argv[0]} failed (exit {result.returncode})")
    return result.stdout


def inspect_content(path, suffix, digest, reviewed_digest):
    fields = {}
    if suffix == ".svg":
        svg = ET.parse(path).getroot()
        if svg.tag != "{http://www.w3.org/2000/svg}svg":
            raise ValueError("invalid SVG root or namespace")
        viewbox = svg.get("viewBox", "").replace(",", " ").split()
        size = viewbox[2:] if len(viewbox) == 4 else [svg.get("width"), svg.get("height")]
        if all(size):
            dimensions = [float(re.sub(r"px$", "", value)) for value in size]
            if min(dimensions) <= 0:
                raise ValueError("invalid SVG dimensions")
            fields["dimensions"] = dimensions
    elif suffix == ".pdf":
        output = command("pdfinfo", str(path))
        fields["pages"] = int(re.search(r"^Pages:\s+(\d+)$", output, re.M)[1])
        if fields["pages"] != 1:
            return fields, "expected a one-page résumé"
        if digest != reviewed_digest:
            return fields, "résumé hash differs from reviewed copy"
    elif MIMES[suffix].startswith(("image/", "video/")):
        output = command(
            "ffprobe", "-v", "error", "-protocol_whitelist", "file,pipe",
            "-select_streams", "v:0", "-show_entries", "stream=width,height,codec_name",
            "-of", "json", str(path),
        )
        stream, = json.loads(output)["streams"]
        dimensions = [stream["width"], stream["height"]]
        codecs = {
            ".avif": {"av1"}, ".gif": {"gif"}, ".ico": {"bmp", "png"},
            ".jpg": {"mjpeg"}, ".jpeg": {"mjpeg"}, ".png": {"png"},
            ".webp": {"webp"}, ".webm": {"vp8", "vp9", "av1"},
        }
        if min(dimensions) < 1 or (suffix in codecs and stream["codec_name"] not in codecs[suffix]):
            raise ValueError("invalid dimensions or unexpected media codec")
        if suffix == ".mp4":
            with path.open("rb") as stream_file:
                if stream_file.read(8)[4:] != b"ftyp":
                    raise ValueError("invalid MP4 signature")
        if suffix == ".webm":
            with path.open("rb") as stream_file:
                if b"webm" not in stream_file.read(64):
                    raise ValueError("invalid WebM signature")
        command(
            "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-protocol_whitelist", "file,pipe",
            "-threads", "2", "-i", str(path), "-map", "0:v:0", "-map", "0:a?",
            "-threads", "2", "-f", "null", "-",
        )
        fields["dimensions"] = dimensions
    elif suffix == ".xml":
        ET.parse(path)
    elif suffix == ".json":
        json.loads(path.read_bytes())
    elif suffix in {".glb", ".woff", ".woff2"}:
        signature = {".glb": b"glTF", ".woff": b"wOFF", ".woff2": b"wOF2"}
        with path.open("rb") as stream:
            if stream.read(4) != signature[suffix]:
                raise ValueError("invalid file signature")
    return fields, None


def fetch(base, path, row):
    try:
        opener = build_opener(ProxyHandler({}), NoRedirect())
        with opener.open(base + quote(path, safe="/"), timeout=10) as response:
            row["http_status"] = response.status
            row["mime"] = response.headers.get_content_type()
            return response.read()
    except HTTPError as error:
        row["http_status"] = error.code
        row["mime"] = error.headers.get_content_type()
        return error.read()
    except (OSError, HTTPException) as error:
        row["errors"].append(f"HTTP request failed ({error.reason if isinstance(error, URLError) else type(error).__name__})")
        return None


def verify(path, base, files, casing, references, passive, legacy, reviewed, social, inline):
    suffix = Path(path).suffix.lower()
    row = {
        "source": sorted(references[path]), "path": path, "mime": None,
        "dimensions": None, "sha256": None, "status": "ok", "http_status": None, "errors": [],
    }
    errors = row["errors"]
    if path in passive and path not in files:
        row["status"] = "legacy-reference"
        return row

    disk_file = files.get(path)
    if path in inline:
        data, mime = inline[path]
        row["mime"] = mime
        body = data
    else:
        body = fetch(base, path, row)
        if not disk_file:
            alternate = casing.get(path.casefold())
            if alternate:
                errors.append(f"dist casing differs: {alternate}")
            else:
                errors.append("missing from dist")
        if path in legacy:
            errors.append("legacy public file leaked into dist")

    if body is not None:
        row["sha256"] = hashlib.sha256(body).hexdigest()
        if path not in inline and row["http_status"] != 200:
            errors.append(f"HTTP {row['http_status']}")
        elif suffix != ".html" and (row["mime"] == "text/html" or HTML_BODY.match(body.lstrip(b"\xef\xbb\xbf"))):
            errors.append("HTTP 200 returned HTML for an asset (SPA fallback)")
        elif row["mime"] not in {MIMES[suffix], *MIME_ALIASES.get(suffix, ())}:
            errors.append(f"expected {MIMES[suffix]}, got {row['mime']}")
        if not body:
            errors.append("empty response")

    try:
        if disk_file:
            disk_digest = hashlib.sha256(disk_file.read_bytes()).hexdigest()
            row["dist_sha256"] = disk_digest
            if body is not None and disk_digest != row["sha256"]:
                errors.append("HTTP bytes differ from dist")
            fields, problem = inspect_content(disk_file, suffix, disk_digest, reviewed.get(path))
        elif path in inline:
            with tempfile.NamedTemporaryFile(suffix=suffix) as temporary:
                temporary.write(body)
                temporary.flush()
                fields, problem = inspect_content(Path(temporary.name), suffix, row["sha256"], None)
        else:
            fields, problem = {}, None
        row.update(fields)
        if problem:
            errors.append(problem)
        if path in social and row["dimensions"] != [1200, 630]:
            errors.append("expected a 1200 × 630 social image")
    except (ValueError, IndexError, KeyError, TypeError, ET.ParseError, OSError, subprocess.TimeoutExpired) as error:
        errors.append(f"invalid {suffix} ({type(error).__name__}: {error})")
    row["status"] = "fail" if errors else "ok"
    return row


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=PROJECT / "dist", help="built dist directory")
    parser.add_argument("--project-root", type=Path, default=PROJECT, help="matching source checkout")
    parser.add_argument("--port", type=int, default=4951, help="IPv4 loopback preview port")
    parser.add_argument("--manifest", type=Path, default=Path("assets441.json"))
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("--port must be in 1–65535")
    for executable in ("ffmpeg", "ffprobe", "pdfinfo"):
        if not shutil.which(executable):
            parser.error(f"{executable} must be on PATH")
    root = args.root.resolve()
    project = args.project_root.resolve()
    if not all(file.is_file() for file in (root / "index.html", project / "index.html", project / "tests/release.test.js")):
        parser.error("--root must contain a production index.html and --project-root the matching source")
    base = f"http://127.0.0.1:{args.port}"
    errors = []
    entries = [file for file in root.rglob("*") if file.is_symlink() or file.is_file()]
    for file in entries:
        if file.is_symlink():
            errors.append(f"unexpected symlink in dist: /{file.relative_to(root).as_posix()}")
    files = {
        "/" + file.relative_to(root).as_posix(): file
        for file in entries if not file.is_symlink()
    }
    casing = {path.casefold(): path for path in files}
    if len(casing) != len(files):
        errors.append("dist contains case-colliding paths")
    references = defaultdict(set)
    metadata = defaultdict(set)
    inline = {}
    social = set()

    def add(path, source):
        if path:
            references[path].add(source)

    def omit_unused_icons(code, source):
        def record(match):
            path = match[2]
            if path not in LEGACY_ICONS:
                return match[0]
            metadata[path].add(source)
            return ""
        return ICON_FIELD.sub(record, code)

    # The standalone screening entry shares media intentionally shipped with the site.
    modules = []
    for entry in ("index.html", "trailer.html"):
        if (project / entry).is_file():
            modules.extend(Markup((project / entry).read_text()).modules)
    sources = dict(source_graph(project, modules))
    slugs = dynamic_families(sources, add, errors)
    reviewed = {
        "/resumes/" + name: digest for name, digest in re.findall(
            r'"([\w-]+\.pdf)":\s*"([a-f0-9]{64})"',
            (project / "tests/release.test.js").read_text(),
        )
    }
    if len(reviewed) != 2:
        errors.append("expected two reviewed résumé hashes")
    for path in ["/robots.txt", "/sitemap.xml", *reviewed]:
        add(path, "release contract")

    site = Markup((root / "index.html").read_text())
    host = urlsplit(site.canonical or "").netloc
    if not host or not any(name == "og:image" for name, _ in site.social):
        errors.append("production index is missing canonical host or og:image")
    if not site.modules:
        errors.append("production index is missing the entry module")
    for name, url in site.social:
        path = local_path(url, "/index.html", host, relative=True)
        if path and MIMES[Path(path).suffix.lower()].startswith("image/"):
            add(path, f"dist/index.html ({name})")
            social.add(path)
        else:
            errors.append(f"{name} must reference a local production image")

    emitted_modules = set()
    for path, file in sorted(files.items()):
        suffix = file.suffix.lower()
        if suffix not in MIMES:
            errors.append(f"unexpected file type in dist: {path}")
            continue
        if suffix not in {".js", ".mjs", ".css", ".html", ".svg"}:
            continue
        location = "dist" + path
        try:
            code = file.read_text()
        except (OSError, UnicodeError):
            errors.append(f"unreadable text asset: {location}")
            continue
        if suffix in {".js", ".mjs"}:
            code = omit_unused_icons(code, location)
        if suffix == ".html":
            markup = Markup(code)
            for url in markup.urls:
                add(local_path(url, path, host, relative=True), location)
        if suffix == ".svg":
            try:
                svg = ET.fromstring(code)
                for element in svg.iter():
                    for attribute in ("href", "{http://www.w3.org/1999/xlink}href"):
                        add(local_path(element.get(attribute, ""), path, host, relative=True), location)
            except ET.ParseError:
                pass  # Report the parse error in content verification.
        for url in paths(code):
            add(local_path(url, path, host, relative=suffix == ".css", vite_preload=suffix in {".js", ".mjs"}), location)
        if suffix in {".js", ".mjs"}:
            emitted_modules.update(re.findall(
                r"""["']\.\./products/([\w-]+)\.jsx["']\s*:\s*\(\)\s*=>""", code
            ))
        for mime, payload in INLINE.findall(code):
            try:
                data = base64.b64decode(payload, validate=True)
            except ValueError:
                errors.append(f"invalid inline {mime} payload in {location}")
                continue
            extension = next((ext for ext, kind in MIMES.items() if kind == mime), None)
            if extension is None:
                errors.append(f"unrecognized inline asset MIME in {location}: {mime}")
                continue
            key = "/@inline/" + hashlib.sha256(data).hexdigest() + extension
            inline[key] = (data, mime)
            add(key, location)

    for slug in sorted(set(slugs) - emitted_modules):
        errors.append(f"missing generated lazy-module loader for {slug}")
    for source, code in sources.items():
        if source == "src/constants/index.js":
            code = omit_unused_icons(code, source)
        for url in paths(code):
            if url.startswith("/") and not url.startswith("/src/"):
                add(local_path(url, "/" + source), source)

    public = {
        "/" + file.relative_to(project / "public").as_posix()
        for file in (project / "public").rglob("*") if file.is_file()
    }
    legacy_folded = {
        path.casefold() for path in public if path not in references
    } | {path.casefold() for path in LEGACY_ICONS}
    legacy = LEGACY_ICONS | {path for path in files if path.casefold() in legacy_folded}
    passive = set(metadata) - set(references)
    for path, origins in metadata.items():
        references[path].update(origins)
    for path in files:
        if Path(path).suffix.lower() in MIMES and path not in references:
            add(path, "dist inventory")

    with ThreadPoolExecutor(max_workers=4) as pool:
        rows = list(pool.map(
            lambda path: verify(path, base, files, casing, references, passive, legacy, reviewed, social, inline),
            sorted(references),
        ))
    failed = [row for row in rows if row["status"] == "fail"]
    manifest = {
        "base_url": base, "root": str(root), "status": "fail" if errors or failed else "ok",
        "errors": errors, "assets": rows,
    }
    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.write_text(json.dumps(manifest, indent=2) + "\n")
    for error in errors:
        print(error)
    for row in failed:
        print(f"{row['path']}: " + "; ".join(row["errors"]))
    print(f"{len(rows)} manifest entries, {len(failed)} asset failures, {len(errors)} inventory failures")
    return int(bool(errors or failed))


if __name__ == "__main__":
    raise SystemExit(main())
