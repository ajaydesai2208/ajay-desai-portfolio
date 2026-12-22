"""Verify Proof and Work history against an existing loopback production preview."""

import argparse

from playwright.sync_api import expect, sync_playwright


PROOFS = (("finsight", "lapchat"), ("lapchat", "feedback"), ("feedback", None))


def verify_proof(page, base, slug, successor, tab, source="", source_project="finsight"):
    origin_url = base + source
    page.goto(origin_url, wait_until="domcontentloaded")
    if source:
        # Begin the keyboard walk above Proof, while retaining the source fragment.
        expect(page.locator("#product-title")).to_be_focused()
        page.locator(".site-nav .monogram").focus()
    page.evaluate('history.replaceState({...history.state, testEntry: "preserved"}, "")')
    length = page.evaluate("history.length")
    proof = page.locator(f'.proof44 a[href="#{slug}"]')
    for _ in range(80):
        if proof.evaluate("(link) => document.activeElement === link"):
            break
        page.keyboard.press(tab)
    expect(proof).to_be_focused()
    reading_position = page.evaluate("scrollY")
    page.keyboard.press("Enter")
    title = page.locator("#product-title")
    expect(page).to_have_url(base + "#" + slug)
    expect(page.locator("#projects")).to_have_attribute("data-work", slug)
    expect(title).to_be_focused()
    assert page.evaluate("history.length") == length + 1

    draft = page.locator('[data-product="lapchat"] input')
    if slug == "lapchat":
        draft.fill("Draft for Studio")

    page.go_back()
    expect(page).to_have_url(origin_url)
    expect(proof).to_be_focused()
    expect(page.locator("#projects")).to_have_attribute("data-work", source_project)
    assert page.evaluate("history.state.testEntry") == "preserved"
    positions = page.evaluate("""async () => {
        const positions = [];
        for (let frame = 0; frame < 12; frame++) {
            await new Promise(requestAnimationFrame);
            positions.push(scrollY);
        }
        return positions;
    }""")
    assert all(abs(position - reading_position) <= 2 for position in positions), positions
    expect(proof).to_be_focused()
    page.keyboard.press(tab)
    if successor:
        expect(page.locator(f'.proof44 a[href="#{successor}"]')).to_be_focused()
    else:
        expect(page.locator("#projects .pick41")).to_be_focused()

    page.go_forward()
    expect(page).to_have_url(base + "#" + slug)
    expect(page.locator("#projects")).to_have_attribute("data-work", slug)
    expect(title).to_be_focused()
    if slug == "lapchat":
        expect(draft).to_have_value("Draft for Studio")
    page.go_back()
    expect(proof).to_be_focused()
    assert page.evaluate("history.length") == length + 1


def verify_work(page, base):
    page.goto(base + "#projects", wait_until="domcontentloaded")
    projects = page.locator("#projects")
    title = page.locator("#product-title")
    expect(projects).to_have_attribute("data-work", "finsight")
    picker = projects.locator(".pick41")
    picker.click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(picker).to_be_focused()
    picker.click()
    dialog.locator('[href="#lapchat"]').click()
    expect(page).to_have_url(base + "#lapchat")
    expect(title).to_be_focused()
    expect(dialog).to_be_hidden()
    neighbors = projects.get_by_role("navigation", name="Other projects").get_by_role("link")
    for index in (0, 1):
        link = neighbors.nth(index)
        destination = base + link.get_attribute("href")
        link.click()
        expect(page).to_have_url(destination)
        expect(title).to_be_focused()
        page.go_back()
        expect(page).to_have_url(base + "#lapchat")
        expect(title).to_be_focused()
        page.go_forward()
        expect(page).to_have_url(destination)
        expect(title).to_be_focused()
        page.go_back()
        expect(page).to_have_url(base + "#lapchat")
        expect(title).to_be_focused()
    page.go_back()
    expect(page).to_have_url(base + "#projects")
    expect(projects).to_have_attribute("data-work", "finsight")
    expect(title).to_be_focused()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", type=int)
    args = parser.parse_args()
    base = f"http://127.0.0.1:{args.port}/"
    with sync_playwright() as playwright:
        for engine in (playwright.chromium, playwright.webkit):
            # macOS WebKit uses Option-Tab for full keyboard navigation.
            tab = "Alt+Tab" if engine.name == "webkit" else "Tab"
            with engine.launch(headless=True) as browser:
                for width in (390, 1440):
                    context = browser.new_context(
                        viewport={"width": width, "height": 900}, reduced_motion="reduce",
                    )
                    context.route("**/*", lambda route: route.continue_()
                                  if route.request.url.startswith(base) else route.abort())
                    for slug, successor in PROOFS:
                        with context.new_page() as page:
                            verify_proof(page, base, slug, successor, tab)
                        print(f"{engine.name} {width} {slug}: Back, Tab, Forward, repeat Back passed", flush=True)
                    with context.new_page() as page:
                        verify_proof(page, base, "feedback", None, tab, "#lapchat", "lapchat")
                    print(f"{engine.name} {width}: Proof return to an existing project fragment passed", flush=True)
                    with context.new_page() as page:
                        verify_work(page, base)
                    print(f"{engine.name} {width}: picker and Previous/Next history passed", flush=True)
                    context.close()


if __name__ == "__main__":
    main()
