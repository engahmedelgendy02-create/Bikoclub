from playwright.sync_api import sync_playwright
import os
base='http://127.0.0.1:8341'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 anon=b.new_context()
 assert anon.request.get(base+'/api/club-admin/layout/v1').status==401
 assert anon.request.get(base+'/api/club-admin/layout/v1',headers={'x-qa':'guest'}).status==403
 for w in [320,375,430]:
  c=b.new_context(viewport={'width':w,'height':812},is_mobile=True,has_touch=True,extra_http_headers={'x-qa':'owner'})
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  t=c.new_page();t.set_default_timeout(4500)
  t.on('dialog',lambda d:d.accept())
  t.goto(base+'/club-layout-owner.html')
  t.locator('[data-gate=room] input[data-field=titleAr]').wait_for()
  assert t.evaluate('document.documentElement.scrollWidth')==w
  t.locator('#language').click();assert t.locator('html').get_attribute('dir')=='ltr'
  assert t.evaluate('document.documentElement.scrollWidth')==w
  assert len(t.locator('#rows fieldset').all())==5
  if w==375:
   t.locator('[data-gate=room] input[data-field=titleAr]').fill('بوابة بيكو التجريبية')
   t.locator('[data-gate=room] select').select_option('books')
   t.locator('[data-gate=cinema] [data-move=earlier]').click()
   t.locator('[data-gate=quest] input[type=checkbox]').uncheck()
   t.locator('#ar').click();assert 'بوابة بيكو التجريبية' in t.locator('#preview').inner_text()
   t.screenshot(path='/tmp/biko_layout_owner_en375.png')
   def save(button):
    with t.expect_response(lambda r:r.url.endswith('/api/club-admin/layout/v1') and r.request.method=='PUT') as q:
     t.locator('#'+button).click()
    assert q.value.status==200,q.value.status
   def live(): return anon.request.get(base+'/api/club-layout/v1').json()['gates']
   save('save');assert len(live())==5 and live()[0]['id']=='room'
   t.reload();assert t.locator('[data-gate=room] input[data-field=titleAr]').input_value()=='بوابة بيكو التجريبية'
   save('publish');assert len(live())==4 and live()[0]['id']=='cinema'
   home=c.new_page();home.goto(base+'/qa-layout-fixture.html')
   home.locator('html[data-layout-ready=true]').wait_for()
   assert home.locator('main a.world-gate').first.get_attribute('href')=='/club-watch.html'
   assert home.locator('a.world-gate[href="/club-quests.html"]').get_attribute('hidden') is not None
   assert 'بوابة بيكو التجريبية' in home.locator('#tour-room').inner_text()
   assert home.locator('#tour-room img').get_attribute('src')=='/club-scene/gate-books.webp'
   save('restore');assert len(live())==4
   assert t.locator('[data-gate=quest] input[type=checkbox]').is_checked()
   save('publish');assert len(live())==5
  print(f'PASS {w}px RTL/LTR')
  c.close()
 b.close()
print('PASS 401/403, approved cover, reorder, preview, draft isolation, test publication, restore as draft, compatibility adapter')
