"""Check synchronized trade receipts and individual live project films on a local preview."""
import sys

from playwright.sync_api import sync_playwright


def check_trade(page):
    art = page.locator("[data-story=tape]")
    art.evaluate('e => e.scrollIntoView({block:"center",behavior:"instant"})')
    page.get_by_role("button", name="Reset fill").click()
    replay = art.locator("..").locator("button")
    replay.click()
    rows = page.evaluate("""async () => {
        const changes = [], start = performance.now();
        const demo = document.querySelector('.trade41');
        const art = document.querySelector('[data-story=tape]');
        const opacity = q => getComputedStyle(demo.querySelector(q)).opacity;
        while (performance.now()-start < 4900) {
            await new Promise(requestAnimationFrame);
            const frame = [demo.dataset.trace, demo.hasAttribute('data-replaying'),
                art.dataset.caption, opacity('.trade44-booked-units'),
                opacity('.trade44-log p:last-child strong')];
            if (JSON.stringify(frame) !== JSON.stringify(changes.at(-1))) changes.push(frame);
        }
        return changes;
    }""")
    states = [row[2:] for row in rows if row[1]]
    assert states == [
        ["Opening position", "0", "0"],
        ["Fill accepted", "1", "0"],
        ["Duplicate stopped", "1", "1"],
    ], rows
    assert rows[-1][:3] == ["reset", False, "Opening position"], rows
    replay.click()
    page.get_by_role("button", name="Apply fill").click()
    assert page.locator(".trade41").get_attribute("data-replaying") is None


def check_projects(page):
    assert page.locator(".sequence, .voyage-reel").count() == 0
    links = page.locator(".library41 nav a")
    keys = links.evaluate_all("links => links.map(a => a.hash.slice(1))")
    assert len(set(keys)) == len(keys) == 12
    assert page.locator(".stage41").count() == len(keys)
    page.locator("#projects").evaluate("el=>el.scrollIntoView({behavior:'instant'})")
    assert page.locator(".neighbors41").count() == 0
    assert page.locator(".pick41").count() == 1
    featured = page.locator(".stage41:visible").evaluate_all("nodes => nodes.map(n=>n.id)")
    assert featured == ["finsight","lapchat"]
    for key in featured:
        product = page.locator(f"#{key} .theatre41")
        product.locator(".frame41").wait_for()
        # Sample at equal intervals, including taller stacked phone layouts.
        travel = .8
        if page.viewport_size["width"] <= 690:
            travel += dict(anime=335, feedback=245, vaaj=225, legal=180, lapchat=140,
                           finquant=90, findash=110, chat=170, finsight=145).get(key,0)/page.viewport_size["height"]
        for step in [0,1,2,3,1]:
            top = .84 - travel*(step+.4)/3.5
            product.evaluate("""(el, fraction) => scrollBy({
                top:el.getBoundingClientRect().top-innerHeight*fraction,behavior:'instant'
            })""",top)
            page.wait_for_function("(args)=>document.querySelector(args[0]).dataset.preview===args[1]",
                                   arg=[f"#{key} .theatre41",str(step)],timeout=2200)
    sample = """c => {
        const pixels = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let hash = 0;
        for (let i = 3; i < pixels.length; i += 16) hash = (31*hash + pixels[i]) | 0;
        return hash;
    }"""
    drawings = set()
    for key in keys:
        page.locator(".pick41").click()
        page.locator(f'.library41 a[href="#{key}"]').click()
        frame = page.locator(f'.frame41[data-product="{key}"]:visible')
        frame.wait_for()
        assert page.locator(".frame41:visible").count() == 2
        assert page.locator(f"#{key} .theatre41").get_attribute("data-preview") == "manual"
        canvas = page.locator(f"#{key} .project-film canvas")
        assert page.url.endswith("#"+key)
        canvas.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
        page.locator(f"#{key} .project-replay").click()
        page.wait_for_timeout(160)
        entry = canvas.evaluate(sample)
        page.wait_for_timeout(760)
        middle = canvas.evaluate(sample)
        assert entry and middle and entry != middle, (key, entry, middle)
        drawings.add(middle)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), key
    assert len(drawings) == 12
    page.go_back()
    page.wait_for_function("key => document.activeElement.closest('.stage41')?.id === key",arg=keys[-2])
    page.locator(f'.frame41[data-product="{keys[-2]}"]:visible').wait_for()
    page.go_forward()
    page.wait_for_function("key => document.activeElement.closest('.stage41')?.id === key",arg=keys[-1])
    page.locator(f'.frame41[data-product="{keys[-1]}"]:visible').wait_for()
    for width in (320, 360, 390, 430, 740, 741, 882, 1024, 1366, 1920, 2560):
        page.set_viewport_size(dict(width=width, height=830))
        page.wait_for_timeout(115)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width


with sync_playwright() as engines:
    for engine, initial_width in [(engines.chromium, 1440), (engines.webkit, 390)]:
        browser = engine.launch()
        page = browser.new_page(viewport=dict(width=initial_width, height=900))
        errors = []
        page.on("pageerror", errors.append)
        page.set_default_timeout(6000)
        page.add_init_script("""
            const write = CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText = function(...args) {
                if(this.canvas.dataset.story && args[2]===207) this.canvas.dataset.caption=args[0];
                return write.apply(this,args);
            };
        """)
        page.goto(f"http://127.0.0.1:{int(sys.argv[1])}/", wait_until="networkidle")
        check_trade(page)
        check_projects(page)
        assert not errors, errors
        print(engine.name, "passed")
        browser.close()
