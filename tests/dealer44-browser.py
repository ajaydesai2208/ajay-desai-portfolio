"""Check reversible Home and dealership composition against the private build."""

import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

import os

BASE = os.environ.get("PORTFOLIO_URL", "http://127.0.0.1:4944/")


def capture(page, output, width, name):
    page.screenshot(path=output / f"{width}-{name}.jpg", type="jpeg", quality=86)


def frame(page, stage, beat):
    stage.evaluate("""(stage, beat) => {
        const bounds = stage.getBoundingClientRect();
        window.scrollBy({top: bounds.top + bounds.height / 2 -
            innerHeight * (.94 - .65 * beat), behavior: 'instant'});
    }""", beat)
    page.wait_for_function(
        """beat => Math.abs(+document.querySelector('[data-beat=dealer]').style
            .getPropertyValue('--beat') - beat) < .01""", arg=beat,
    )


def material(page):
    return page.evaluate("""() => {
        const opacity = selector => +getComputedStyle(document.querySelector(selector)).opacity;
        return {
            roof: opacity('.dealer41-roof'), glass: opacity('.dealer44-glass'),
            walls: opacity('.dealer41-walls'), forecourt: opacity('.dealer41-base'),
            eligibility: opacity('.dealer44-eligible'),
        };
    }""")


def exercise(browser, width, height, output):
    context = browser.new_context(viewport={"width": width, "height": height})
    context.route("**/*", lambda route: route.continue_()
                  if route.request.url.startswith(BASE) else route.abort())
    page = context.new_page()
    page.goto(BASE)
    page.locator(".hero4-art[data-ready]").wait_for(state="attached")
    disc = page.locator(".hero4-eclipse")
    static_disc = disc.evaluate("node => getComputedStyle(node).transform")
    capture(page, output, width, "home")
    page.mouse.wheel(0, round(height * .29))
    page.wait_for_function("scrollY > 100")
    expect(page.locator(".hero4-debris-near")).not_to_have_css("opacity", "0")
    assert disc.evaluate("node => getComputedStyle(node).transform") == static_disc
    capture(page, output, width, "first-scroll")

    stage = page.locator("[data-beat=dealer]")
    dealer = page.locator(".dealer41")
    status = dealer.locator("#dealer43-collection-status")
    publish = dealer.get_by_role("button", name="Publish page")
    storefront = dealer.locator(".dealer41-published")
    frame(page, stage, .18)
    stage.locator(".dealer41-roof").evaluate("image => image.decode()")
    connector = page.locator(".chapter41-connector")
    expect(connector).to_have_attribute("data-active", "")
    capture(page, output, width, "print-to-roof")

    frame(page, stage, .28)
    roof = material(page)
    assert 0 < roof["roof"] < 1 and roof["walls"] == roof["forecourt"] == 0, roof
    capture(page, output, width, "roof")
    frame(page, stage, .38)
    glass = material(page)
    assert glass["glass"] > .4 and glass["walls"] < .12 and glass["forecourt"] == 0, glass
    capture(page, output, width, "glass")
    frame(page, stage, .52)
    structure = material(page)
    assert structure["roof"] == 1 and structure["walls"] > .75 and structure["forecourt"] == 0, structure
    capture(page, output, width, "structure")

    frame(page, stage, .65)
    vehicles = material(page)
    assert vehicles["walls"] == 1 and vehicles["forecourt"] > .8 and vehicles["eligibility"] == 0, vehicles
    capture(page, output, width, "vehicles")

    frame(page, stage, .80)
    settled = material(page)
    assert settled == {"roof": 1, "glass": 0, "walls": 1, "forecourt": 1, "eligibility": .82}, settled
    assert stage.locator(".dealer41-roof").count() == 1
    capture(page, output, width, "assembled")
    frame(page, stage, .28)
    reverse = material(page)
    assert abs(roof["roof"] - reverse["roof"]) < .04 and reverse["forecourt"] == 0, reverse

    expect(status).to_contain_text("Awaiting dealer approval")
    expect(publish).to_be_disabled()
    expect(storefront).to_contain_text("No collection published yet.")
    dealer.get_by_role("button", name="Collections").focus()
    expect(dealer.locator(".dealer41-art")).to_have_attribute("data-dealer-still", "")
    assert material(page) == settled
    dealer.get_by_label("Vehicle type").select_option("Road")
    assert material(page)["eligibility"] == 0
    dealer.get_by_label("Vehicle type").select_option("Trail")
    expect(status).to_contain_text("1 vehicle")
    dealer.get_by_role("button", name="Approve collection + page").click()
    expect(publish).to_be_enabled()
    publish.click()
    expect(storefront).to_contain_text("Switchback 450")
    capture(page, output, width, "published")

    page.goto(BASE + "#experience")
    expect(stage.locator(".dealer41-roof")).to_have_css("opacity", "1")
    page.goto(BASE + "#experience-revvable")
    expect(stage.locator(".dealer41-roof")).to_have_css("opacity", "1")
    page.emulate_media(reduced_motion="reduce")
    page.goto(BASE)
    stage.scroll_into_view_if_needed()
    assert material(page) == settled
    context.close()
    print(f"{width}×{height} Home, reversible material stages, focus, publication and still modes passed.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    args.evidence.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for width, height in ((1800, 962), (390, 844)):
                exercise(browser, width, height, args.evidence)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
