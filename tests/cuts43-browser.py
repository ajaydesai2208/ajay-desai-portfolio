"""Check the project match cuts against a running loopback V4.3 build."""

import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


PROBE = """() => {
  window.matchRecords = [];
  new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!node.matches?.("[data-cut43]")) continue;
        const path = node.querySelector("polyline");
        const record = {
          kind: node.dataset.cut43,
          decorative: node.inert && node.getAttribute("aria-hidden") === "true",
          pointer: getComputedStyle(node).pointerEvents,
          positions: getComputedStyle(node).position,
          copies: node.querySelectorAll("video, audio, img, input, text").length,
          paths: node.querySelectorAll("polyline").length,
          layerCount: document.querySelectorAll("[data-cut43]").length,
          mask: node.querySelectorAll("mask rect[fill=black]").length,
          background: node.style.backgroundImage,
          frames: [],
        };
        matchRecords.push(record);
        const start = performance.now();
        const sample = () => {
          if (!node.isConnected) return;
          const theatre = document.querySelector(".theatre41").getBoundingClientRect();
          record.frames.push({
            elapsed: performance.now() - start,
            width: theatre.width,
            points: path?.getAttribute("points").split(" ").map(pair => pair.split(",").map(Number)),
          });
          requestAnimationFrame(sample);
        };
        sample();
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
}"""

CURRENT_POINTS = """(source) => {
  const theatre = document.querySelector(".theatre41").getBoundingClientRect();
  if (source === "lapchat") {
    const lane = document.querySelector(".signal-lap-lane:not(.signal-lap-return) i").getBoundingClientRect();
    return [lane.left, (lane.left + lane.right) / 2, lane.right]
      .map(x => [x - theatre.left, lane.top + lane.height / 2 - theatre.top]);
  }
  const marks = [...document.querySelectorAll(".quant-track[data-chart-selected=true] .quant-mark")].slice(-3);
  return marks.map(mark => {
    const rect = mark.getBoundingClientRect();
    return [rect.left + rect.width / 2 - theatre.left, rect.top + rect.height / 2 - theatre.top];
  });
}"""


def assert_points(actual, expected, tolerance):
    assert len(actual) == len(expected) == 3
    assert all(abs(a - e) < tolerance
               for point, target in zip(actual, expected, strict=True)
               for a, e in zip(point, target, strict=True)), (actual, expected)


def wait_product(page, slug):
    frame = page.locator(f'.frame41[data-product="{slug}"]')
    expect(frame).to_be_visible()
    expect(page.locator(".frame41:not([hidden])")).to_have_count(1)
    return frame


def select_neighbor(page, slug, phone):
    link = page.locator(f'.neighbors41 [href="#{slug}"]')
    if phone:
        link.tap()
    else:
        link.click()


def scene(browser, url, width, height, start, reduced="no-preference", slow=False):
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=width == 390, is_mobile=width == 390,
                            reduced_motion=reduced)
    page.set_default_timeout(6000)
    page.held_modules = []

    def route_request(route):
        if not route.request.url.startswith(url):
            route.abort()
            return
        if slow and "/assets/lapchat-" in route.request.url and route.request.url.endswith(".js"):
            # An adjacent study may start fetching before the visitor clicks.
            page.held_modules.append(route)
            return
        route.continue_()
    page.route("**/*", route_request)
    page.goto(url + "#" + start, wait_until="domcontentloaded")
    wait_product(page, start)
    page.evaluate("document.fonts.ready")
    page.evaluate(PROBE)
    return page


def full_cut(page, start, stop, width, evidence):
    if start == "finquant":
        page.get_by_role("button", name="Rebase to 100").click()
        page.get_by_role("button", name="Bracken", exact=False).click()
        page.evaluate("""async () => {
          const scope = document.querySelector(".quant");
          await new Promise(requestAnimationFrame);
          await Promise.allSettled(scope.getAnimations({subtree:true}).map(animation => animation.finished));
        }""")
    origin = page.evaluate(CURRENT_POINTS, start)
    select_neighbor(page, stop, width == 390)
    frame = wait_product(page, stop)
    expect(page.locator("#product-title")).to_be_focused()
    page.wait_for_function("matchRecords[0]?.frames.some(frame => frame.elapsed > 130)")
    if evidence:
        page.screenshot(path=evidence / f"{width}-{start}-to-{stop}.jpg", type="jpeg", quality=85)
    expect(page.locator("[data-cut43]")).to_have_count(0)
    record, = page.evaluate("matchRecords")
    assert record["kind"] == "message"
    assert record["paths"] == 1 and record["copies"] == 0
    assert record["layerCount"] == 1 and record["mask"] > 0
    assert record["decorative"] and record["pointer"] == "none" and record["positions"] == "absolute"
    assert len(record["frames"]) >= 6, record
    assert_points(record["frames"][0]["points"], origin, 2.5)
    assert_points(record["frames"][-1]["points"], page.evaluate(CURRENT_POINTS, stop), 3)
    if stop == "lapchat":
        expect(frame.get_by_text("0 stored", exact=True)).to_be_visible()
        expect(frame.get_by_text("No ACK", exact=True)).to_be_visible()
        axis = record["frames"][0]["points"][0][1]
        assert any(abs(sample["points"][0][1] - axis) > 8 for sample in record["frames"])
    if evidence:
        (evidence / f"{width}-{start}-to-{stop}.json").write_text(json.dumps(record))
    return len(record["frames"])


def interrupted(page, width, reason):
    select_neighbor(page, "lapchat", width == 390)
    expect(page.locator('[data-cut43="message"]')).to_have_count(1)
    if reason == "keyboard":
        page.keyboard.press("Tab")
        expect(page.get_by_role("button", name="Reset ↺", exact=True)).to_be_focused()
    elif reason == "resize":
        page.set_viewport_size({"width": width + 12, "height": 844})
    elif reason == "pause":
        page.get_by_role("button", name="Pause motion").click()
    else:
        page.emulate_media(reduced_motion="reduce")
        expect(page.get_by_role("button", name="Play motion")).to_be_visible()
    expect(page.locator("[data-cut43]")).to_have_count(0, timeout=300)
    wait_product(page, "lapchat")


def rapid_choice(page, width):
    select_neighbor(page, "lapchat", width == 390)
    expect(page.locator('[data-cut43="message"]')).to_have_count(1)
    page.locator('.neighbors41 [href="#legal"]').evaluate("link => link.click()")
    frame = wait_product(page, "legal")
    expect(frame.get_by_role("article", name="Inspected document")).to_be_visible()
    expect(page.locator("[data-cut43]")).to_have_count(0)
    assert page.evaluate("matchRecords.every(record => record.layerCount === 1)")
    page.go_back()
    wait_product(page, "lapchat")
    expect(page.locator("[data-cut43]")).to_have_count(0)


def picker(page, width):
    page.get_by_role("button", name="All 12 projects", exact=False).click()
    link = page.get_by_role("dialog").get_by_role("link", name="Mythical Fridge", exact=False)
    link.scroll_into_view_if_needed()
    source = link.locator("img").evaluate("""async image => {
      await image.decode();
      return image.currentSrc;
    }""")
    if width == 390:
        link.tap()
    else:
        link.click()
    wait_product(page, "fridge")
    record = page.evaluate("matchRecords[0]")
    assert record and record["kind"] == "thumbnail" and source in record["background"], record
    assert record["pointer"] == "none" and record["decorative"]
    expect(page.locator("[data-cut43]")).to_have_count(0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", type=int)
    parser.add_argument("--evidence", type=Path)
    args = parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True, exist_ok=True)
    url = f"http://127.0.0.1:{args.port}/"
    with sync_playwright() as playwright:
        for width, height in [(390, 844), (1440, 900)]:
            cases = [
                ("finquant", "forward"), ("lapchat", "reverse"),
                ("finquant", "keyboard"), ("finquant", "resize"), ("finquant", "preference"),
                ("finquant", "pause"), ("finquant", "rapid"),
                ("finquant", "paused"), ("finquant", "reduced"), ("finquant", "latency"),
                ("finquant", "thumbnail"),
            ]
            for start, case in cases:
                browser = playwright.chromium.launch()
                try:
                    page = scene(browser, url, width, height, start,
                                 reduced="reduce" if case == "reduced" else "no-preference",
                                 slow=case == "latency")
                    if case in ("forward", "reverse"):
                        stop = "lapchat" if case == "forward" else "finquant"
                        print(f"{width} {case}: {full_cut(page, start, stop, width, args.evidence)} frames")
                    elif case in ("keyboard", "resize", "preference", "pause"):
                        interrupted(page, width, case)
                    elif case == "rapid":
                        rapid_choice(page, width)
                    elif case == "thumbnail":
                        picker(page, width)
                    else:
                        if case == "paused":
                            page.get_by_role("button", name="Pause motion").click()
                        select_neighbor(page, "lapchat", width == 390)
                        if case == "latency":
                            page.wait_for_timeout(400)
                            assert page.held_modules, "Lapchat was not intercepted"
                            expect(page.get_by_text("Loading Lapchat…")).to_be_visible()
                            for pending in page.held_modules:
                                pending.continue_()
                        wait_product(page, "lapchat")
                        expect(page.locator("[data-cut43]")).to_have_count(0)
                        assert page.evaluate("matchRecords.length") == 0
                    print(f"{width} {case} passed", flush=True)
                finally:
                    browser.close()


if __name__ == "__main__":
    main()
