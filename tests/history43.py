"""Run the default project-history regression against an existing loopback preview."""
import argparse
from pathlib import Path

from playwright.sync_api import TimeoutError, expect, sync_playwright


def verify(browser, engine, base, evidence):
    context = browser.new_context(
        viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True,
    )
    try:
        context.route("**/*", lambda route: route.continue_()
                      if route.request.url.startswith(base) else route.abort())
        page = context.new_page()
        page.goto(base)
        page.get_by_role("link", name="Selected work", exact=True).tap()
        expect(page).to_have_url(base + "#projects")
        title = page.locator("#product-title")
        expect(title).to_have_text("Finsight AI")
        page.locator(".pick41").tap()
        neighbor = page.locator(".library41 nav")
        finquant = neighbor.get_by_role("link", name="FinQuant", exact=False)
        finquant.scroll_into_view_if_needed()
        finquant.tap()
        expect(page).to_have_url(base + "#finquant")

        page.go_back()
        expect(page).to_have_url(base + "#projects")
        expect(title).to_have_text("Finsight AI")
        expect(title).to_be_focused()
        # Sample after the focus assertion so a later native scroll cannot pass
        # just because the heading was visible for one frame.
        frames = title.evaluate("""async title => {
            const header = document.querySelector('.site-nav');
            const frames = [];
            for (let index = 0; index < 12; index++) {
                await new Promise(requestAnimationFrame);
                const rect = title.getBoundingClientRect();
                frames.push({
                    titleTop: rect.top, titleBottom: rect.bottom,
                    headerBottom: header.getBoundingClientRect().bottom,
                    viewport: innerHeight, scroll: scrollY
                });
            }
            return frames;
        }""")
        for frame in frames:
            assert frame["headerBottom"] <= frame["titleTop"] < frame["titleBottom"] <= frame["viewport"], frame
        positions = [frame["scroll"] for frame in frames]
        assert max(positions) - min(positions) <= 2, positions

        # Option-Tab uses full keyboard navigation in the macOS WebKit runner.
        page.keyboard.press("Alt+Tab" if engine == "webkit" else "Tab")
        expect(page.locator("#finsight").get_by_role("button", name="Reset", exact=False)).to_be_focused()
    except Exception:
        if evidence:
            page.screenshot(path=evidence / f"history43-{engine}-default.png")
        raise
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", type=int)
    parser.add_argument("--evidence", type=Path)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("port must be between 1 and 65535")
    if args.evidence:
        args.evidence.mkdir(parents=True, exist_ok=True)

    failures = []
    with sync_playwright() as playwright:
        for engine in ("chromium", "webkit"):
            browser = getattr(playwright, engine).launch()
            try:
                verify(browser, engine, f"http://127.0.0.1:{args.port}/", args.evidence)
                print(f"{engine}: default Back passed")
            except (AssertionError, TimeoutError) as error:
                failures.append(f"{engine}: {error}")
            finally:
                browser.close()
    for failure in failures:
        print(failure)
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
