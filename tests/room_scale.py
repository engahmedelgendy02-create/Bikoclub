"""Run from repo root with CHROME set to a Chromium executable. No external requests."""
from playwright.sync_api import sync_playwright
import subprocess,statistics,math
import http.server,threading,functools,os,json,sys
from pathlib import Path
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory='public'))
threading.Thread(target=server.serve_forever,daemon=True).start()
root='http://127.0.0.1:'+str(server.server_port)
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--mute-audio'])
 for width,prior in [(375,True),(375,False),(320,False),(1280,False)]:
  phone=width<=480
  t=b.new_page(viewport=dict(width=width,height=720 if width==320 else 812),has_touch=phone,is_mobile=phone,device_scale_factor=2)
  t.set_default_timeout(10000)
  t.route('**/*',lambda r:r.continue_() if r.request.url.startswith(root+'/') else r.abort())
  if prior:
   source=subprocess.check_output(['git','show','058e124:public/club-media/club-stage.js'])
   t.route('**/club-stage.js',lambda r:r.fulfill(body=source,content_type='text/javascript'))
  t.goto(root+'/club.html')
  t.locator('a[href="/club-biko.html"]:visible').first.click()
  t.wait_for_url('**/club-biko.html')
  def verify(n):
   assert t.locator('#biko-zoom').input_value()==str(n)
   assert t.locator('#zoom-value').inner_text()==str(n)+'%'
   assert t.evaluate('document.documentElement.scrollWidth')<=width
  cv=t.locator('#room-webgl canvas.stage-cpu')
  if phone:cv.wait_for()
  t.wait_for_timeout(750)
  verify(80 if prior or not phone else 75)
  print(width,'before' if prior else 'after',t.locator('#zoom-value').inner_text(),'scrollWidth',t.evaluate('document.documentElement.scrollWidth'))
  if not prior:assert t.evaluate('localStorage.getItem("biko-room-display-size-v1")') is None
  if phone:
   t.locator('#room-stage-column').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
   t.wait_for_timeout(200)
   t.screenshot(path=out/f'{width}-{"before" if prior else "after"}.png')
  if not prior and phone:
   t.locator('[data-gesture="wave"]').click()
   t.wait_for_timeout(750)
   assert t.locator('[data-gesture="wave"].selected-motion').count()
   gap=cv.evaluate("""c=>{
    const r=c.getBoundingClientRect(),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let i=d.length-1
    while(i>=0&&!d[i])i-=4
    if(i<0)throw Error('empty canvas')
    return document.querySelector('#room-stage-controls').getBoundingClientRect().top-r.top-(1+Math.floor(i/4/c.width))*r.height/c.height
   }""")
   print('wave clearance',gap);assert gap>0
   for target,btn in [(55,'zoom-out'),(105,'zoom-in'),(80,'zoom-out')]:
    for _ in range(abs(int(t.locator('#biko-zoom').input_value())-target)//5):
     t.locator('#'+btn).click()
    verify(target)
    if target!=80:assert t.locator('#'+btn).is_disabled()
   t.reload();cv.wait_for();verify(80)
   t.locator('#biko-zoom').press('ArrowRight')
   chosen=int(t.locator('#biko-zoom').input_value());assert chosen!=80
   t.reload();cv.wait_for();verify(chosen)
   print('bounds 55-105, saved 80 and',chosen,'PASS')
  t.close()
 b.close()
