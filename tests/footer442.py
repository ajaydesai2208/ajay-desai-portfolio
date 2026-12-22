import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
port=sys.argv[1]
out=Path('Footer')/port;out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 for eng in (pw.chromium,pw.webkit):
  b=eng.launch()
  for w,h in [(390,844),(882,952),(1440,900)]:
   name=f'{eng.name}-{w}'
   size=dict(width=w,height=h)
   p=b.new_page(viewport=size,has_touch=w<1000,record_video_dir='raw',record_video_size=size)
   p.set_default_timeout(6000)
   p.goto('http://127.0.0.1:'+port+'/');p.evaluate('document.fonts.ready')
   def shot(t):p.screenshot(path=out/(name+'-'+t+'.jpg'))
   def center(q):q.evaluate("q=>q.scrollIntoView({block:'center',behavior:'instant'})");p.wait_for_timeout(250)
   shot('home')
   for i,sel in enumerate(['.dealer41-art','.trade41','.proof44-table']):
    center(p.locator(sel).first);shot(str(i))
   footer=p.locator('footer')
   assert footer.locator('button').count()==0 and footer.locator('a').count()>=3
   expect(footer).to_contain_text('©');expect(footer).to_contain_text('CC BY')
   q=p.get_by_role('button',name='How I built this')
   expect(q).to_have_count(1);assert p.locator('.career41-role').first.locator('.behind43').count()==1
   center(q);assert q.locator('img').evaluate('async e=>{await e.decode();return e.naturalWidth>0}')
   for mode in ['escape','button']:
    q.focus();p.keyboard.press('Enter');dialog=p.locator('.story42')
    expect(dialog).to_be_visible()
    for label in ['Before','After','Play']:dialog.get_by_role('button',name=label,exact=True).click()
    p.wait_for_function("document.querySelector('.story42 video').currentTime>0")
    dialog.get_by_role('button',name='Pause',exact=True).click()
    assert dialog.locator('video').evaluate('e=>e.paused')
    shot('case')
    if mode=='escape':p.keyboard.press('Escape')
    else:dialog.get_by_role('button',name='Close case study').click()
    expect(q).to_be_focused()
   # Reopen in the same task, before the previous native close event fires.
   q.click()
   expect(dialog.locator("video")).to_be_attached()
   q.evaluate("""q=>new Promise(resolve=>{
     const d=document.querySelector('.story42')
     d.addEventListener('close',()=>requestAnimationFrame(()=>resolve(true)),{once:true})
     d.close()
     q.click()
   })""")
   expect(dialog).to_be_visible()
   expect(dialog.locator("video")).to_be_attached()
   p.keyboard.press('Escape')
   expect(q).to_be_focused()
   for i in range(3):
    top=footer.get_by_role('link',name='Back to top');center(top);shot('footer')
    if w<1000:top.tap()
    else:top.click()
    p.wait_for_function('scrollY < 2')
   print(name,'pass rapid reopen + 2 modal 3 top',flush=True)
   v=p.video;p.close();v.save_as(out/(name+'.webm'))
  b.close()
