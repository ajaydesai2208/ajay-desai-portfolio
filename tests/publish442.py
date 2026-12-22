"""Exercise the stage after menu navigation and Publish beside the fixed header."""
import sys
from playwright.sync_api import sync_playwright, expect


def check(browser, port, width, height):
    p = browser.new_page(viewport=dict(width=width, height=height), has_touch=True)
    p.set_default_timeout(4500)
    p.goto(f"http://127.0.0.1:{port}/")
    p.evaluate("document.fonts.ready")
    if width < 500:
        p.get_by_role("button", name="Menu").first.tap()
    p.get_by_role("link", name="Experience", exact=True).first.click()
    p.wait_for_function("location.hash === '#experience'")
    stage = p.locator(".dealer41-diorama")
    for beat, opacity in ((.18, "0"), (.94, "1"), (.18, "0"), (.94, "1")):
        stage.evaluate("""(stage, beat) => {
            const box = stage.getBoundingClientRect();
            scrollBy({top:box.top + box.height/2 - innerHeight*(.94 - beat*.65),behavior:'instant'});
        }""", beat)
        expect(stage.locator(".dealer41-roof")).to_have_css("opacity", opacity)
    dealer = p.locator(".dealer41")
    button = dealer.get_by_role("button", name="Publish page")
    approve = dealer.get_by_role("button", name="Approve collection + page")
    for y, keyboard in ((95, False), (95, True), (height//2, False)):
        approve.tap()
        expect(button).to_be_enabled()
        button.focus()
        button.evaluate("""(e,y)=>scrollBy({top:e.getBoundingClientRect().top-y,behavior:'instant'})""", y)
        p.wait_for_function("y=>Math.abs(document.activeElement.getBoundingClientRect().top-y)<2",arg=y)
        if keyboard:
            button.press("Enter")
        else:
            button.tap()
        expect(dealer.locator("#dealer43-collection-status")).to_contain_text("Published to storefront")
        expect(dealer.locator(".dealer44-preview")).to_contain_text("Live storefront")
        p.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
        top = button.bounding_box()["y"]
        assert abs(top-y) < 3, (y,top)
        if keyboard:
            expect(button).to_be_focused()
        print(browser.browser_type.name, width, "Enter" if keyboard else "tap", y, top, flush=True)
        dealer.get_by_role("button", name="Reset", exact=False).first.click()
        expect(button).to_be_disabled()
    p.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        for engine in [pw.chromium, pw.webkit]:
            browser = engine.launch()
            try:
                for size in [(320,740),(390,844),(1440,900)]:
                    check(browser, int(sys.argv[1]), *size)
            finally:
                browser.close()
