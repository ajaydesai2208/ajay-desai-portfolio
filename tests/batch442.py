"""Deliver the first exit and entry in a single observer callback, as during a busy frame."""
import sys
from playwright.sync_api import sync_playwright, expect

BATCH = """
const Native = IntersectionObserver;
window.batches = [];
window.IntersectionObserver = class extends Native {
  constructor(callback, options) {
    let pending = [];
    super((entries, observer) => {
      const target = entries[0].target;
      if (target.matches('#projects,.dealer41,.stage41')) {
        pending.push(...entries);
        if (!pending.some(e => e.isIntersecting)) return;
        entries = pending;
        pending = [];
        batches.push([target.id || target.className, entries.map(e => e.isIntersecting)]);
      }
      callback(entries, observer);
    }, options);
  }
};
"""

with sync_playwright() as pw:
    for engine in (pw.chromium, pw.webkit):
        browser = engine.launch()
        try:
            page = browser.new_page(viewport=dict(width=390, height=844))
            page.add_init_script(BATCH)
            page.goto("http://127.0.0.1:" + sys.argv[1] + "/")
            page.wait_for_selector("#product-title", state="attached")
            page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            for selector in (".dealer41-diorama", "#product-title"):
                page.locator(selector).evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
                if selector.startswith("."):
                    page.wait_for_function("document.querySelector('.dealer41-roof').naturalWidth>0", timeout=3000)
                else:
                    expect(page.locator(".frame41[data-product=finsight]")).to_be_visible(timeout=3000)
            batches = page.evaluate("batches")
            print(engine.name, batches)
            assert any(k == "projects" and flags == [False, True] for k, flags in batches)
        finally:
            browser.close()
