"""Check the portfolio's scroll flight and resting orbit against a local build."""
import sys
from playwright.sync_api import sync_playwright

url = f"http://127.0.0.1:{int(sys.argv[1])}/"
sample = """() => ['.flyby', '.outpost', '.eva'].map(selector =>
  getComputedStyle(document.querySelector(selector)).transform)"""
with sync_playwright() as pw:
    for engine, width, height in [(pw.chromium, 1600, 930), (pw.webkit, 390, 844)]:
        browser = engine.launch()
        page = browser.new_page(viewport=dict(width=width, height=height))
        errors = []
        page.on("pageerror", errors.append)
        page.goto(url, wait_until="networkidle")
        page.wait_for_selector(".flyby[data-flying]")
        assert page.locator(".expedition[data-ready]").count() == 0
        start = page.evaluate(sample)[0]
        for layer in page.locator("canvas.instrument-drawing").all():
            layer.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
            page.wait_for_function("""e=> e.getContext('2d').getImageData(0,0,e.width,e.height)
                .data.some((value,i)=>i%4===3&&value>80)""", arg=layer.element_handle(), timeout=4000)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert start != page.evaluate(sample)[0]
        # A cold project import expands the work panel below the final drawing.
        page.locator(".frame41[data-product=finsight]").wait_for(state="visible", timeout=5000)
        page.locator(".expedition").evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_selector(".expedition[data-ready][data-visible]")
        page.wait_for_timeout(1000)
        page.evaluate("scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_timeout(800)
        first = page.evaluate(sample)
        page.wait_for_timeout(700)
        assert all(a != b for a,b in zip(first, page.evaluate(sample)))
        page.locator(".motion-switch").click()
        page.wait_for_timeout(100)
        frozen = page.evaluate(sample)
        page.wait_for_timeout(300)
        assert frozen == page.evaluate(sample)
        page.locator(".motion-switch").click()
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_timeout(150)
        assert not page.locator(".flyby").is_visible()
        frozen = page.evaluate(sample)
        page.wait_for_timeout(300)
        assert frozen == page.evaluate(sample)
        assert not errors, errors
        print(engine.name, width, "passed", flush=True)
        browser.close()
