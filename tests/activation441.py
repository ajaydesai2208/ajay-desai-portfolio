"""Exercise the built preview with bundled Playwright. Run from the project root."""
import argparse
import hashlib
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

def exercise(browser, url, width, reduced):
    page = browser.new_page(viewport={"width": width, "height": 844 if width < 500 else 900},
                            reduced_motion="reduce" if reduced else "no-preference",
                            has_touch=width < 500)
    page.set_default_timeout(5000)
    page.goto(url)
    page.evaluate("document.fonts.ready")
    def center(locator):
        locator.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")

    trade = page.locator(".trade41")
    position = trade.locator(".trade41-positions")
    apply = trade.get_by_role("button", name="Apply fill")
    replay = trade.get_by_role("button", name="Replay fill")
    center(trade.locator("figure").first)
    def unchanged():
        expect(trade.locator(".trade44-booked-units")).to_have_css("opacity", "1")
        expect(replay).to_be_disabled()
        expect(trade.get_by_role("status")).to_contain_text("starts at 120 units")
        assert trade.get_attribute("data-input") is None

    unchanged()
    apply.focus()
    unchanged()
    apply.dispatch_event("pointerdown", {"pointerType":"touch"})
    apply.dispatch_event("pointercancel", {"pointerType":"touch"})
    unchanged()
    apply.press("Space")
    expect(apply).to_be_focused()
    expect(position).to_contain_text("160 units")
    replay.press("Enter")
    expect(trade.get_by_role("status")).to_contain_text("Duplicate")
    expect(position).to_contain_text("160 units")
    for selector in [".research41", ".claims41"]:
        scene = page.locator(selector)
        button = scene.locator("button").first
        center(button)
        button.focus()
        button.dispatch_event("pointerdown")
        button.dispatch_event("pointercancel")
        assert scene.get_attribute("data-input") is None
        button.press("Enter")
        assert scene.get_attribute("data-input") is not None
    center(page.locator("#about"))
    center(apply)
    expect(position).to_contain_text("160 units")
    expect(trade.get_by_role("status")).to_contain_text("1 applied")
    for _ in range(2):
        trade.get_by_role("button",name="Reset fill").click()
        expect(position).to_contain_text("120 units")
        expect(replay).to_be_disabled()
        expect(trade.get_by_role("status")).to_contain_text("120 units · 0 applied")
    page.reload()
    image = page.locator(".behind43 img")
    center(image)
    response = page.request.get(url + "film/publish-thumb.jpg")
    assert response.status == 200 and response.headers["content-type"].startswith("image/jpeg")
    assert hashlib.sha256(response.body()).digest() == hashlib.sha256(Path("public/film/publish-thumb.jpg").read_bytes()).digest()
    expect(image).to_be_visible()
    assert image.evaluate("async e=>{await e.decode();return e.naturalWidth>=2*e.width && e.naturalHeight>=2*e.height}")
    page.wait_for_function("""Array.from(document.querySelectorAll('.dealer41-inventory img')).every(e=>e.naturalWidth>0)""")
    page.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("port", type=int, nargs="?", default=4951)
    args = parser.parse_args()
    with sync_playwright() as pw:
        for engine in [pw.chromium, pw.webkit]:
            b = engine.launch()
            try:
                for w in [390,1440]:
                    for reduced in [False,True]:
                        exercise(b, f"http://127.0.0.1:{args.port}/",w,reduced)
                        print(engine.name,w,"reduced" if reduced else "motion","passed",flush=True)
            finally:
                b.close()
