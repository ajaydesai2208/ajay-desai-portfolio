"""Verify the V4.3 dealer and its adjacent scenes on an existing loopback preview."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def frame(locator, fraction=0.14):
    locator.evaluate("""(element, fraction) => {
        scrollBy({top: element.getBoundingClientRect().top - innerHeight * fraction, behavior: 'instant'});
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }""", fraction)


def snapshot(page, output, label):
    page.screenshot(path=output / f"{label}.png")


def tool(dealer, name):
    dealer.get_by_role("button", name=name, exact=True).click()
    expect(dealer.get_by_role("region", name=name, exact=True)).to_be_visible()


def check_marker(dealer, vehicle=None):
    mark = dealer.locator("[data-selection]")
    if vehicle is None:
        expect(mark).to_have_count(0)
        return
    expect(mark).to_have_count(1)
    expect(dealer.locator(f'[data-dealer-vehicle="{vehicle}"][data-included="true"] [data-selection]')).to_be_visible()
    assert mark.evaluate("""el => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(el).backgroundImage.includes('gradient');
    }""")


def publish(page, dealer, touch, target):
    action = dealer.get_by_role("button", name="Publish page")
    if touch:
        frame(action, target)
        header = page.locator(".site-nav").bounding_box()
        mini = dealer.locator(".dealer42-mini").bounding_box()
        art = dealer.locator(".dealer41-diorama").bounding_box()
        box = action.bounding_box()
        assert art["y"] + art["height"] < header["height"], art
        assert header["height"] <= mini["y"] and mini["y"] + mini["height"] <= page.viewport_size["height"], mini
        assert header["height"] <= box["y"] and box["y"] + box["height"] <= page.viewport_size["height"], box
        start = page.evaluate("scrollY")
        page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        expect(dealer.get_by_role("status")).to_contain_text("Published to storefront.")
        assert abs(page.evaluate("scrollY") - start) <= 2
        expect(dealer.locator(".dealer42-mini")).to_have_attribute("data-assembled", "")
    else:
        action.press("Enter")
        expect(action).to_be_focused()
    expect(action).to_be_disabled()
    expect(dealer.locator(".dealer41-art")).to_have_attribute("data-assembled", "")


def exercise(page, dealer, touch, output, label):
    storefront = dealer.locator(".dealer41-published")
    status = dealer.get_by_role("status")
    approve = dealer.get_by_role("button", name="Approve collection + page")
    publish_page = dealer.get_by_role("button", name="Publish page")
    vehicle_type = dealer.get_by_label("Vehicle type")
    ceiling = dealer.get_by_label("Price ceiling")
    check_marker(dealer, "switchback")

    tool(dealer, "Site Health")
    dealer.get_by_role("button", name="Check page").click()
    expect(status).to_contain_text("No public collection page")
    expect(status).to_contain_text("approve and publish")
    dealer.get_by_role("button", name="Go to Collections").click()
    expect(dealer.get_by_role("button", name="Collections", exact=True)).to_be_focused()
    vehicle_type.select_option("Touring")
    ceiling.select_option("9000")
    check_marker(dealer)
    expect(approve).to_be_disabled()
    expect(status).to_contain_text("No matches")
    expect(dealer.locator(".dealer42-lot-held li")).to_have_count(3)
    tool(dealer, "Site Health")
    expect(status).to_contain_text("Change the collection filters")
    dealer.get_by_role("button", name="Go to Collections").click()
    ceiling.select_option("15000")
    check_marker(dealer, "wayfarer")
    frame(dealer.locator(".dealer41-inventory"))
    snapshot(page, output, f"{label}-collections")
    vehicle_type.select_option("All types")

    tool(dealer, "Promotions")
    apply = dealer.get_by_role("button", name="Apply to draft listings")
    expect(apply).to_be_disabled()
    dealer.get_by_role("button", name="Preview rebate").click()
    card = dealer.locator("[data-dealer-vehicle=switchback]")
    expect(card).to_have_attribute("data-offer", "preview")
    expect(card).to_contain_text("$8,290 after rebate")
    expect(dealer.locator("[data-dealer-vehicle=ridgeline]")).to_contain_text("Ineligible")
    expect(dealer.locator("[data-dealer-vehicle=wayfarer]")).to_contain_text("Ineligible")
    apply.click()
    expect(card).to_have_attribute("data-offer", "applied")
    frame(dealer.locator(".dealer41-inventory"))
    snapshot(page, output, f"{label}-promotion")

    tool(dealer, "SEO")
    dealer.get_by_role("button", name="Inspect search preview").click()
    preview = dealer.locator("#dealer42-search")
    expect(preview).to_contain_text("Switchback 450, Ridgeline 700, Wayfarer 900")
    vehicle_type.select_option("Trail")
    expect(preview.locator(".dealer43-result-title")).to_have_text("Trail motorcycles up to $15,000 | Northline Motor Co.")
    expect(preview).to_contain_text("Browse Switchback 450 at Northline Motor Co.")
    expect(preview).not_to_contain_text("Ridgeline")
    frame(preview)
    snapshot(page, output, f"{label}-search")

    tool(dealer, "Collections")
    expect(publish_page).to_be_disabled()
    approve.click()
    expect(storefront).to_contain_text("No collection published yet")
    publish(page, dealer, touch, target=.54)
    expect(storefront).to_contain_text("$500 rebate")
    snapshot(page, output, f"{label}-published-rebate")

    tool(dealer, "Promotions")
    dealer.get_by_role("button", name="Remove draft rebate").click()
    expect(card).not_to_have_attribute("data-offer", "applied")
    expect(storefront).to_contain_text("$500 rebate")
    tool(dealer, "Site Health")
    expect(status).to_contain_text("Page state changed")
    dealer.get_by_role("button", name="Recheck page").click()
    expect(status).to_contain_text("Published page differs from this draft")
    frame(status)
    snapshot(page, output, f"{label}-health-stale")

    dealer.get_by_role("button", name="Go to Collections").click()
    expect(publish_page).to_be_disabled()
    approve.click()
    expect(storefront).to_contain_text("$500 rebate")
    publish(page, dealer, touch, target=.38)
    expect(storefront).not_to_contain_text("$500 rebate")
    if not touch:
        publish_page.press("Enter")
        expect(storefront).not_to_contain_text("$500 rebate")

    tool(dealer, "Site Health")
    expect(status).to_contain_text("Recheck to confirm the latest publication")
    dealer.get_by_role("button", name="Recheck page").click()
    expect(status).to_contain_text("Sample page is ready for discovery")
    expect(status).to_have_attribute("data-checked", "true")
    frame(status)
    snapshot(page, output, f"{label}-health-current")

    dealer.get_by_role("button", name="Reset demo").click()
    expect(vehicle_type).to_have_value("All types")
    expect(ceiling).to_have_value("15000")
    expect(storefront).to_contain_text("No collection published yet")
    check_marker(dealer, "switchback")


def motion_and_neighbors(page, dealer, mode, output, label):
    if mode == "paused":
        page.get_by_role("button", name="Pause motion").click()
        expect(page.locator("html")).to_have_attribute("data-paused", "")
    if mode == "reduced":
        assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
        expect(page.locator("html")).to_have_attribute("data-paused", "")

    # Keep the inventory visible while the filter commits, then inspect the
    # real cards immediately. No transition code runs on ordinary scrolling.
    lot = dealer.locator(".dealer41-inventory")
    frame(lot, .35)
    viewport = page.viewport_size
    page.evaluate("""() => {
        window.dealer43Motion = [];
        const animate = Element.prototype.animate;
        Element.prototype.animate = function (keyframes, options) {
            if (this.matches('[data-dealer-vehicle]')) window.dealer43Motion.push(this.dataset.dealerVehicle);
            return animate.call(this, keyframes, options);
        };
    }""")
    dealer.get_by_label("Vehicle type").evaluate("""select => {
        select.value = 'Road';
        select.dispatchEvent(new Event('change', {bubbles: true}));
    }""")
    check_marker(dealer, "ridgeline")
    moves = page.evaluate("window.dealer43Motion")
    assert bool(moves) == (mode == "motion"), (label, moves)
    frame(lot)
    snapshot(page, output, f"{label}-filtered")

    about = page.locator("#about")
    role = page.locator(".career41-role")
    first = role.nth(0)
    second = role.nth(1)
    expect(first.get_by_role("heading", name="Revvable", exact=True)).to_be_visible()
    expect(second.get_by_role("heading", name="JPMorgan Chase", exact=True)).to_be_visible()
    positions = []
    for neighbor, target in (("about-to-dealer", first.get_by_role("heading", name="Revvable", exact=True)),
                             ("dealer-to-trade", second.get_by_role("heading", name="JPMorgan Chase", exact=True))):
        for percent in (.80, .45, .15, .45) if mode == "motion" else (.45,):
            frame(target, percent)
            state = target.evaluate("""element => ({
                top: Math.round(element.getBoundingClientRect().top),
                height: innerHeight,
                scene: getComputedStyle(document.querySelector('.dealer41-art')).getPropertyValue('--scene'),
                scroll: scrollY
            })""")
            state["neighbor"] = neighbor
            state["targetFraction"] = percent
            positions.append(state)
            snapshot(page, output, f"{label}-{neighbor}-{len(positions)}")
        if mode == "motion":
            assert abs(positions[-1]["scroll"] - positions[-3]["scroll"]) <= 2, positions[-4:]

    expect(about.get_by_role("link", name="See where I’ve worked")).to_have_attribute("href", "#experience")
    expect(dealer.get_by_label("Vehicle type")).to_have_value("Road")
    expect(dealer.locator(".dealer41-published")).to_contain_text("No collection published yet")
    return {"viewport": viewport, "mode": mode, "movingCards": moves, "neighbors": positions}


def keyboard(dealer, page, engine, output, label):
    first = dealer.get_by_role("button", name="Collections", exact=True)
    first.focus()
    key = "Alt+Tab" if engine == "webkit" else "Tab"
    for control in [
        dealer.get_by_role("button", name="Promotions", exact=True),
        dealer.get_by_role("button", name="SEO", exact=True),
        dealer.get_by_role("button", name="Site Health", exact=True),
        dealer.get_by_label("Vehicle type"),
        dealer.get_by_label("Price ceiling"),
        dealer.get_by_role("button", name="Approve collection + page"),
    ]:
        page.keyboard.press(key)
        expect(control).to_be_focused()
        assert control.evaluate("el => getComputedStyle(el).outlineStyle !== 'none'")
    frame(dealer.get_by_role("button", name="Approve collection + page"))
    snapshot(page, output, f"{label}-keyboard-focus")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", type=int)
    parser.add_argument("--evidence", required=True, type=Path)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("port must be between 1 and 65535")
    args.evidence.mkdir(parents=True, exist_ok=True)
    base = f"http://127.0.0.1:{args.port}/"
    results = {}
    failures = 0
    with sync_playwright() as playwright:
        for engine in ("chromium", "webkit"):
            browser = getattr(playwright, engine).launch()
            try:
                for width, height in ((390, 844), (1440, 900)):
                    for mode in ("motion", "paused", "reduced"):
                        label = f"{engine}-{width}-{mode}"
                        touch = width < 500
                        context = browser.new_context(
                            viewport={"width": width, "height": height}, has_touch=touch, is_mobile=touch,
                            reduced_motion="reduce" if mode == "reduced" else "no-preference",
                        )
                        context.route("**/*", lambda route: route.continue_()
                                      if route.request.url.startswith(base) else route.abort())
                        page = context.new_page()
                        try:
                            page.goto(base + "#experience")
                            dealer = page.locator(".dealer41")
                            if mode == "motion":
                                keyboard(dealer, page, engine, args.evidence, label)
                                exercise(page, dealer, touch, args.evidence, label)
                            results[label] = motion_and_neighbors(page, dealer, mode, args.evidence, label)
                            if mode != "motion":
                                dealer.get_by_role("button", name="Approve collection + page").click()
                                publish(page, dealer, touch, target=.46)
                            print(f"{label}: passed", flush=True)
                        except Exception as error:
                            snapshot(page, args.evidence, f"{label}-failure")
                            results[label] = {"error": str(error)}
                            failures += 1
                            print(f"{label}: {error}", flush=True)
                        finally:
                            context.close()
            finally:
                browser.close()
    (args.evidence / "results.json").write_text(json.dumps(results, indent=2) + "\n")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
