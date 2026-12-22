from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--enable-features=WebContentsForceDark'])
 p=b.new_page(is_mobile=True,has_touch=True,viewport={'width':360,'height':800},color_scheme='dark',service_workers='block')
 sent=[]
 def route(r):
  url=r.request.url
  if r.request.method=='OPTIONS':r.fulfill(headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST'})
  elif 'bg_submit_report' in url:
   sent.append(r.request.post_data_json)
   r.fulfill(json='01234567-1234-1234-1234-123456789abc',headers={'Access-Control-Allow-Origin':'*'})
  elif url.startswith('https://local.test/') and Path(url.split('/')[-1]).is_file():r.fulfill(path=url.split('/')[-1])
  else:r.abort()
 p.route('**/*',route)
 p.on('pageerror',lambda e:print('error',e))
 p.goto('https://local.test/backgammon.html')
 p.wait_for_timeout(650)
 for w,h in [(320,680),(412,850),(360,800)]:
  p.set_viewport_size({'width':w,'height':h})
  p.wait_for_timeout(120)
  print(w,p.evaluate('[document.body.scrollWidth,document.body.scrollHeight,document.querySelectorAll(".piece").length]'))
  assert p.evaluate('document.body.scrollWidth<=innerWidth && document.querySelectorAll(".piece").length===30')
 from PIL import Image,ImageStat
 from io import BytesIO
 def light(selector):
  img=Image.open(BytesIO(p.locator(selector).first.screenshot())).convert("L")
  return ImageStat.Stat(img).median[0]
 white,black=light(".piece.white"),light(".piece.black")
 assert p.evaluate("getComputedStyle(document.querySelector('#board')).backgroundColor")=='rgb(185, 129, 75)'
 assert p.evaluate("getComputedStyle(document.querySelector('.piece.black'),'::after').content")=='none'
 print("checker brightness",white,black)
 assert white-black>80
 p.set_default_timeout(2000)
 p.evaluate("resumeGame('two')")
 p.click('#flagAI')
 p.check('[value=tech]')
 p.fill('textarea','בדיקה')
 p.click('button[type=submit]')
 p.wait_for_timeout(350)
 print(p.inner_text('#journalNotice'),len(sent))
 p.evaluate("resumeGame('ai');logGameEvent('decision',{position:BGJournal.snapshot(s),sequence:[]})")
 p.click('#flagAI')
 p.check('input[value=ai]')
 p.click('button[type=submit]')
 p.wait_for_timeout(350)
 print([(x['category'],x['play_mode'],list(x['context'])) for x in sent])
 assert len(sent)==2 and sent[0]['category']=='tech' and sent[0]['play_mode']=='two'
 assert sent[1]['category']=='ai' and 'lastDecision' in sent[1]['context']
 p.context.set_offline(True)
 p.click('#flagAI')
 p.check('[value=tech]')
 p.click('button[type=submit]')
 assert p.evaluate("Object.keys(localStorage).some(k=>k.startsWith('bg.report.'))")
 p.context.set_offline(False)
 p.wait_for_function("!Object.keys(localStorage).some(k=>k.startsWith('bg.report.'))")
 assert len(sent)==3
 p.click('#gameSettingsButton')
 assert p.locator('#gameSettings .game-toggles input[type=checkbox]').count()==4
 p.select_option('#clubLook','dark')
 assert p.input_value('#gameSettings #homeSide')=='left'
 p.select_option('#homeSide','right')
 assert p.locator('#board .bottom').first.get_attribute('data-index')=='11'
 p.uncheck('#help')
 p.click('#gameSettings .done')
 assert p.evaluate("getComputedStyle(document.querySelector('#board')).backgroundColor")=='rgb(120, 25, 30)'
 assert light('.piece.white')-light('.piece.black')>70
 p.reload()
 p.click('#gameSettingsButton')
 assert p.input_value('#clubLook')=='dark' and not p.is_checked('#help')
 assert p.input_value('#homeSide')=='right'
 p.select_option('#homeSide','left')
 assert p.locator('#board .bottom').first.get_attribute('data-index')=='0'
 p.select_option('#clubLook','regular')
 p.click('#gameSettings .done')
 assert p.evaluate("document.documentElement.dataset.look")== 'regular'
 for game in ['chess','draughts']:
  p.goto('https://local.test/index.html#'+game)
  p.click('#gameSettingsButton')
  assert p.locator('#homeSide').count()==0
  assert p.locator('#gameSettings input[type=checkbox]').count()==5
  p.select_option('#clubLook','dark')
  p.click('#gameSettings .done')
  assert p.locator('#board button').count()==64
