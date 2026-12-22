"""Run the Dealer browser regression against a prebuilt, isolated Vite outDir."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def tap_publish(page, role, evidence, label):
    publish = role.get_by_role("button", name="Publish page")
    mini = role.locator(".dealer41-status .dealer42-mini")
    status = role.get_by_role("status")
    large = role.locator(".dealer41-art .dealer41-diorama")
    header = page.locator("header").first
    expect(publish).to_be_enabled()
    expect(mini.locator("img").first).to_have_js_property("complete", True)
    mini.locator("img").first.evaluate("(image) => image.decode()")

    target_y = 300 if page.viewport_size["height"] > 400 else 205
    publish.evaluate("(button, y) => window.scrollBy({top: button.getBoundingClientRect().top - y, behavior: 'instant'})", target_y)
    page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    button_box = publish.bounding_box()
    header_box = header.bounding_box()
    assert large.bounding_box()["y"] + large.bounding_box()["height"] < header_box["height"]
    assert button_box["y"] >= header_box["height"], button_box
    assert button_box["y"] + button_box["height"] <= page.viewport_size["height"], button_box
    assert mini.get_attribute("data-assembled") is None
    roof = mini.locator('[data-layer="roof"]')
    assert roof.evaluate("(image) => getComputedStyle(image).transform") != "none"
    if evidence:
        page.screenshot(path=evidence / f"{label}-approved.png", animations="disabled")

    y = page.evaluate("scrollY")
    page.touchscreen.tap(button_box["x"] + button_box["width"] / 2, button_box["y"] + button_box["height"] / 2)
    expect(status).to_contain_text("Published to storefront.")
    expect(mini).to_have_attribute("data-assembled", "")
    expect(role.locator(".dealer41-art")).to_have_attribute("data-assembled", "")
    expect(publish).to_be_disabled()
    page.wait_for_function("getComputedStyle(document.querySelector('.dealer42-mini [data-layer=roof]')).transform === 'none'")

    result = mini.bounding_box()
    final_y = page.evaluate("scrollY")
    assert abs(final_y - y) <= 2, (label, y, final_y)
    assert header_box["height"] <= result["y"] < result["y"] + result["height"] <= page.viewport_size["height"], result
    assert mini.evaluate("""element => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }"""), result
    if evidence:
        page.screenshot(path=evidence / f"{label}-published.png", animations="disabled")
    print(label, "Publish", button_box, "mini", result, "scroll", (y, final_y), flush=True)


def exercise_tools(page, role, evidence, label):
    scope = role.locator("#dealer41-tool")
    publish = role.get_by_role("button", name="Publish page")
    approve = role.get_by_role("button", name="Approve collection + page")
    status = role.get_by_role("status")
    storefront = role.locator(".dealer41-published")

    role.get_by_role("button", name="Site Health", exact=True).tap()
    role.get_by_role("button", name="Check page").tap()
    expect(status).to_contain_text("No public collection page")
    role.get_by_role("button", name="Go to Collections").tap()
    role.get_by_label("Vehicle type").select_option("Touring")
    role.get_by_label("Price ceiling").select_option("9000")
    expect(status).to_contain_text("No matches")
    expect(approve).to_be_disabled()
    expect(role.locator(".dealer42-lot-held li")).to_have_count(3)
    role.get_by_label("Vehicle type").select_option("Trail")
    expect(role.locator(".dealer42-lot").first.locator("li")).to_have_count(1)
    role.get_by_text("Draft page preview", exact=True).tap()
    expect(role.locator(".dealer42-page")).to_contain_text("Switchback 450")
    role.get_by_text("Draft page preview", exact=True).tap()

    approve.tap()
    role.get_by_role("button", name="Promotions", exact=True).tap()
    apply_offer = role.get_by_role("button", name="Apply to draft listings")
    expect(apply_offer).to_be_disabled()
    role.get_by_role("button", name="Preview rebate").tap()
    expect(scope).to_contain_text("$8,290 after rebate")
    expect(role.locator("[data-dealer-vehicle=ridgeline]")).to_contain_text("Ineligible")
    expect(role.locator("[data-dealer-vehicle=switchback]")).to_have_attribute("data-offer", "preview")
    apply_offer.tap()
    expect(role.locator("[data-dealer-vehicle=switchback]")).to_have_attribute("data-offer", "applied")
    if evidence:
        scope.evaluate("(element) => element.scrollIntoView({block:'center',behavior:'instant'})")
        page.screenshot(path=evidence / f"{label}-promotions.png", animations="disabled")

    role.get_by_role("button", name="SEO", exact=True).tap()
    role.get_by_role("button", name="Inspect search preview").tap()
    expect(scope).to_contain_text("Trail motorcycles up to $9,000 | Northline Motor Co.")
    role.get_by_label("Price ceiling").select_option("12000")
    expect(scope).to_contain_text("Trail motorcycles up to $12,000 | Northline Motor Co.")
    if evidence:
        scope.evaluate("(element) => element.scrollIntoView({block:'center',behavior:'instant'})")
        page.screenshot(path=evidence / f"{label}-seo.png", animations="disabled")
    role.get_by_role("button", name="Collections", exact=True).tap()
    expect(publish).to_be_disabled()
    approve.tap()
    tap_publish(page, role, evidence, label)
    expect(storefront).to_contain_text("$500 rebate")

    role.get_by_role("button", name="Site Health", exact=True).tap()
    expect(status).to_contain_text("Page state changed")
    role.get_by_role("button", name="Recheck page").tap()
    expect(status).to_contain_text("Sample page is ready for discovery")
    if evidence:
        scope.evaluate("(element) => element.scrollIntoView({block:'center',behavior:'instant'})")
        page.screenshot(path=evidence / f"{label}-health.png", animations="disabled")
    role.get_by_role("button", name="Go to Collections").wait_for(state="hidden")
    role.get_by_role("button", name="Collections", exact=True).tap()
    role.get_by_label("Vehicle type").select_option("Road")
    expect(status).to_contain_text("Previous page stays published")
    expect(storefront).to_contain_text("Trail motorcycles up to $12,000")
    expect(role.locator(".dealer42-mini")).to_have_attribute("data-assembled", "")
    expect(publish).to_be_disabled()
    role.get_by_role("button", name="Reset demo").tap()
    expect(role.get_by_label("Vehicle type")).to_have_value("All types")
    expect(storefront).to_contain_text("No collection published yet")
    expect(role.locator(".dealer41-art")).not_to_have_attribute("data-assembled", "")


def run(base, evidence):
    with sync_playwright() as playwright:
        for name in ("chromium", "webkit"):
            browser = getattr(playwright, name).launch()
            for width, height in ((390, 844), (844, 390), (568, 320)):
                label = f"{name}-{width}x{height}"
                context = browser.new_context(
                    viewport={"width": width, "height": height},
                    has_touch=True, is_mobile=True,
                    reduced_motion="reduce" if width > height else "no-preference",
                )
                context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base + "/") else r.abort())
                page = context.new_page()
                page.set_default_timeout(4000)
                page.goto(base + "/#experience", wait_until="domcontentloaded")
                page.add_style_tag(content="html { scroll-behavior: auto !important; }")
                expect(page.locator(".career41-role").first.locator("h3")).to_have_text("Revvable")
                role = page.locator(".career41-role").first.locator(".dealer41")
                role.get_by_role("button", name="Approve collection + page").tap()
                tap_publish(page, role, evidence, label)
                if width < height:
                    role.get_by_role("button", name="Reset demo").tap()
                    exercise_tools(page, role, evidence, f"{label}-trail")
                if evidence and width < height:
                    for index, section in enumerate(page.locator(".career41-role").all()):
                        heading = section.locator("h3").first
                        heading.evaluate("(element) => window.scrollBy({top:element.getBoundingClientRect().top-84,behavior:'instant'})")
                        page.screenshot(path=evidence / f"{label}-role-{index + 1}.png", animations="disabled")
                context.close()
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base + "/") else r.abort())
            page.goto(base + "/#experience", wait_until="domcontentloaded")
            dealer = page.locator(".career41-role").first.locator(".dealer41")
            approve = dealer.get_by_role("button", name="Approve collection + page")
            publish = dealer.get_by_role("button", name="Publish page")
            approve.scroll_into_view_if_needed()
            approve.press("Enter")
            publish.press("Enter")
            expect(publish).to_be_focused()
            expect(dealer.locator(".dealer41-art")).to_have_attribute("data-assembled", "")
            expect(dealer.locator(".dealer42-mini")).to_be_hidden()
            if evidence:
                page.screenshot(path=evidence / f"{name}-1440x900-published.png", animations="disabled")
            page.close()
            browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("outdir", type=Path)
    parser.add_argument("--evidence", type=Path)
    args = parser.parse_args()
    if not (args.outdir / "index.html").is_file():
        parser.error("outdir must contain a built index.html")
    if args.evidence:
        args.evidence.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=args.outdir)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            run(f"http://127.0.0.1:{server.server_port}", args.evidence)
        finally:
            server.shutdown()
            thread.join()
