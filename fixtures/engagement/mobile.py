"""Isolated browser smoke test. No server or real site needed."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

module = Path(__file__).with_name("engagement.mjs").read_text()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME","/tmp/chromium"),args=["--no-sandbox"])
    for width in [320,375]:
        page = browser.new_page(viewport={"width":width,"height":812},is_mobile=True,has_touch=True)
        page.set_content('<meta name="viewport" content="width=device-width"><main></main>')
        page.add_script_tag(type="module",content=module+"\nwindow.fixture={start,apply,cards,visitor}")
        page.wait_for_function("()=>!!window.fixture")
        page.evaluate("""()=>{
          const {start,apply,cards,visitor}=window.fixture;
          let s=start();
          const action={type:'finish',id:'game:maze',event:{kind:'maze.exit',route:['start','key','exit']}};
          s=apply(apply(s,'child',action),'child',action);
          s=apply(s,'adult',{type:'comment',id:'game:maze',value:'pending'});
          if(visitor(s).comments.length || s.completed.length!==1)throw Error('gate');
          window.draw=lang=>{
            document.documentElement.lang=lang;
            document.documentElement.dir=lang==='ar'?'rtl':'ltr';
            const list=document.querySelector('main');
            list.replaceChildren();
            for(const item of cards(s,'child','child',lang)){
              const button=document.createElement('button');
              button.dataset.id=item.id;
              button.style.cssText='display:block;width:100%;min-height:48px';
              button.textContent=item.title+(item.done?' ✓':'');
              button.onclick=()=>{
                s=apply(s,'child',{type:'rate',id:item.id,value:3});
                button.dataset.vote=cards(s,'child','child',lang).find(x=>x.id===item.id).rating;
              };
              list.append(button);
            }
          };
        }""")
        for lang in ["ar","en"]:
            page.evaluate("lang=>draw(lang)",lang)
            for i,key in enumerate(["game:maze","story:oasis","episode:intro"]):
                card=page.locator("button").nth(i)
                assert card.get_attribute("data-id")==key
                card.tap()
                assert card.get_attribute("data-vote")=="3"
            assert page.evaluate("document.documentElement.scrollWidth")==width
            print(browser.version,width,lang,page.locator("button").all_inner_texts())
        page.close()
    browser.close()
