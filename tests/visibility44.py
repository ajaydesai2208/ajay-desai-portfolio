"""Run against the isolated local builds with the installed Playwright browsers."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(sys.argv[1])
ROOT.mkdir(exist_ok=True)
PROBE = """async speed => {
 const receipt=document.querySelector('.finsight__bank-total');
 const panel=receipt.closest('.frame41');
 const header=document.querySelector('.site-nav').getBoundingClientRect().bottom;
 const initial=receipt.getBoundingClientRect();
 const start=initial.top+scrollY-innerHeight-770;
 scrollTo({top:start,behavior:'instant'});
 const samples=[];
 const run=async direction=>{
   const t=performance.now(),base=scrollY;
   await new Promise(done=>{
     function frame(now){
      const b=receipt.getBoundingClientRect();
      const amount=Number(getComputedStyle(receipt).getPropertyValue('--rim'))||0;
      samples.push({ms:Math.round(now-t),y:Math.round(b.top),direction,amount,
       visible:b.top>=header&&b.bottom<=innerHeight,intro:panel.hasAttribute('data-intro')});
      if(direction===1?b.bottom<header-100:b.top>innerHeight+100) return done();
      scrollTo({top:base+direction*(now-t)*speed/1000,behavior:'instant'});
      requestAnimationFrame(frame)
     }
     requestAnimationFrame(frame);
   })
 };
 await run(1); await run(-1);
 return samples
}"""

def test(browser, port, width, height, speed):
    page = browser.new_page(viewport={"width": width, "height": height})
    try:
        page.goto(f"http://127.0.0.1:{port}/")
        page.locator("#projects").evaluate("e=>scrollTo(0,e.offsetTop-innerHeight-400)")
        page.locator(".finsight__primary").wait_for(timeout=5000)
        page.evaluate("document.fonts.ready")
        samples = page.evaluate(PROBE, speed)
        name = f"{browser.browser_type.name}-{port}-{width}-{speed}"
        (ROOT / (name + ".json")).write_text(json.dumps(samples))
        if port == 4943:
            onset = next((v for v in samples if v["intro"]), None)
            if onset:
                last = min(samples, key=lambda v: abs(v["ms"]-onset["ms"]-530) if v["direction"] == 1 else 1e9)
                print(name, "rim end relative to viewport bottom", last["y"]-height, flush=True)
            return
        for direction in (1,-1):
            hit = [v for v in samples if v["direction"] == direction and v["amount"] > .5]
            print(name, direction, len(hit), "frames above half strength", flush=True)
            assert hit and all(v["visible"] for v in hit), name
        assert page.locator(".finsight__primary").first.inner_text().lower().startswith("connect")
        assert page.locator(".sample44").count()==1
        assert page.evaluate("!location.hash && document.querySelector('.theatre41').dataset.selected==='finsight'")
    finally:
        page.close()

with sync_playwright() as pw:
    for engine in (pw.chromium,pw.webkit):
        browser = engine.launch(headless=True)
        for width,height in [(1440,900),(390,844)]:
            test(browser,4943,width,height,320)
            for rate in (320,680,1400,1900):
                test(browser,4944,width,height,rate)
        browser.close()
