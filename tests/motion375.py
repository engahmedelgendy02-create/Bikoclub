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
 t=b.new_page(viewport=dict(width=375,height=812),has_touch=True,is_mobile=True,device_scale_factor=2)
 t.route('**/*',lambda r:r.continue_() if r.request.url.startswith(root+'/') else r.abort())
 baseline='--baseline' in sys.argv
 if baseline:
  source=subprocess.check_output(['git','show','71c1315f15b34364241bfa598624bea47e168aa7:public/club-media/biko-cpu-renderer.mjs'])
  t.route('**/biko-cpu-renderer.mjs',lambda r:r.fulfill(body=source,content_type='text/javascript'))
 t.set_default_timeout(12000)
 t.goto(root+'/club.html',wait_until='domcontentloaded')
 t.locator('a[href="/club-biko.html"]:visible').first.click()
 t.wait_for_url('**/club-biko.html')
 cv=t.locator('#room-webgl canvas.stage-cpu')
 cv.wait_for()
 t.wait_for_timeout(900)
 print('canvas',cv.bounding_box())
 assert t.locator('#biko-zoom').input_value()=='75'
 cv.screenshot(path=out/'ui-75.png')
 for k,n in [('Home',55),('End',105)]:
  t.locator('#biko-zoom').press(k);t.wait_for_timeout(450)
  assert t.locator('#biko-zoom').input_value()==str(n)
  cv.screenshot(path=out/f'ui-{n}.png',timeout=10000)
 t.locator('#turn-right').click();t.wait_for_timeout(500)
 cv.screenshot(path=out/'turn.png')
 data=t.evaluate("""async()=>{
 const {createBikoCpuRenderer}=await import('/club-media/biko-cpu-renderer.mjs')
 const live=document.querySelector('#room-webgl'),box=live.getBoundingClientRect()
 const controls=document.querySelector('#room-stage-controls').getBoundingClientRect()
 // Use the actual room and controls for a synchronous fixed-pose sweep.
 const host=live,original=live.firstChild
 let rows=[]
 for(const zoom of [.55,.75,.8,1.05]){
 const r=await createBikoCpuRenderer()
 for(let i=0;i<36;i++){
 const motion=['idle','wave','bow','look','cheer','ready'][i%6]
 const time=i*.15,orbit=i<6?0:(i-5)*Math.PI/15
 const start=performance.now()
 r.render({mode:'room',host,time,orbit,zoom,gesture:{name:motion,elapsed:1.15}})
 const ms=performance.now()-start
 const cv=host.firstChild,w=cv.width,h=cv.height,p=cv.getContext('2d').getImageData(0,0,w,h).data
 let left=w,right=0,top=h,bottom=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]){
 left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
 rows.push({zoom,i,motion,w,h,ms,clearance:(h-1-bottom)*box.height/h-(box.bottom-controls.top),gap:[left,top,w-1-right,h-1-bottom]})
 }
 r.dispose()
 }
 live.replaceChildren(original);return rows
 }""")
 (out/'frames.json').write_text(json.dumps(data))
 for z in [.55,.75,.8,1.05]:
  rows=[x for x in data if x['zoom']==z];ms=sorted(x['ms'] for x in rows)
  print(z,rows[0], 'min',list(map(min,zip(*(x['gap'] for x in rows)))),'cut',sum(min(x['gap'])==0 for x in rows),'clearance',round(min(x['clearance'] for x in rows),2),'median,p95',ms[18],ms[34])
 times=[x['ms'] for x in data]
 p95=sorted(times)[math.ceil(.95*len(times))-1]
 print('overall median/p95 ms',statistics.median(times),p95,'overlaps',sum(x['clearance']<0 for x in data))
 assert len(data)==144 and all(min(x['gap'])>0 and sum(x['gap'][::2])<x['w'] for x in data)
 if not baseline:
  assert min(x['clearance'] for x in data)>=2
  assert p95<23,'renderer adaptive resolution threshold exceeded'
 b.close()
