"""Run against an isolated, fresh Development demo only. Creates fictional accounts and games."""
import getpass
import tempfile
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),chromium_sandbox=True)
 t=b.new_page(viewport={'width':1380,'height':1000})
 t.set_default_timeout(12000)
 url='http://127.0.0.1:5055/'
 t.on('pageerror',lambda e: print('ERROR',str(e)[:180]))
 t.on('response',lambda r:print(r.status,r.url.split('?')[0]) if r.status>=400 else None)
 import secrets,glob,email,email.policy,os,html,re
 t.goto(url)
 for width in (320,390,768,1366):
  t.set_viewport_size({'width':width,'height':850})
  assert t.evaluate("document.documentElement.scrollWidth")<=width
 t.locator('.account').click()
 t.get_by_text('Try organizer view').click()
 from datetime import datetime,timedelta
 t.goto(url+'Ops/Edit?club=1')
 start=datetime.fromisoformat(t.input_value('#Start'))
 deadline=datetime.fromisoformat(t.input_value('#Closes'))
 assert start-deadline==timedelta(hours=12)
 t.goto(url+'Desk/Faq#attendance')
 t.locator('#attendance summary').first.press('Enter')
 assert '12 hours before kickoff' in t.locator('#attendance p').first.inner_text()
 t.click('#language')
 t.wait_for_selector('html[lang=vi]')
 assert '12 giờ trước giờ bóng lăn' in t.locator('#attendance p').first.text_content()
 t.click('#language')
 t.wait_for_selector('html[lang=en]')
 print('Voting deadline passed')
 t.locator('nav').get_by_text('Admin').click()
 print('hub',t.locator('h1').inner_text())
 t.locator('.subtabs').get_by_text('Members').click()
 t.fill("#member-search","Maya Patel")
 assert t.locator("[data-member]:visible").count()==1
 t.once("dialog",lambda d:d.dismiss())
 t.locator("[data-member]:visible .danger").click()
 t.once("dialog",lambda d:d.accept())
 t.locator("[data-member]:visible .danger").click()
 t.locator('[data-member="Maya Patel"]').get_by_text("Restore").click()
 assert t.locator('[data-member="Maya Patel"] .danger').is_visible()
 print("removal and restore passed")
 signup=t.locator('[data-share]').get_attribute('data-share')
 assert signup=='/Identity/Account/Register'
 u=b.new_page(viewport={'width':375,'height':800})
 u.set_default_timeout(12000)
 u.on('pageerror',lambda e: print('ERROR',str(e)[:160]))
 u.on('response',lambda r:print(r.status,r.url.split('?')[0]) if r.status>=400 else None)
 u.goto(url.rstrip('/')+signup)
 u.focus('#Display')
 u.keyboard.press('Tab')
 assert u.locator('#Email:focus').count()==1
 address=secrets.token_hex(5)+'@example.invalid'
 folder=Path(tempfile.gettempdir())/('nextkick-'+getpass.getuser())/'mail'
 before=set(folder.glob('*.eml'))
 password=secrets.token_hex(3)
 assert u.locator('main input:visible').count()==3
 for k,v in dict(Display='Jamie',Email=address,Password=password).items():u.locator('#'+k).fill(v)
 u.get_by_text('Create account',exact=True).click()
 print('created',u.locator('body').inner_text()[:100])
 def message():
  folder = Path(tempfile.gettempdir())/('nextkick-'+getpass.getuser())/'mail'
  f=max(folder.glob('*.eml'),key=os.path.getmtime)
  msg=email.message_from_bytes(open(f,'rb').read(),policy=email.policy.default)
  assert address in msg['To']
  return html.unescape(re.search('href=["\x27]([^"\x27]+)',msg.get_content())[1])
 assert set(folder.glob('*.eml'))==before
 assert 'Waiting for approval' in u.locator('main').inner_text()
 assert u.goto(url+'Desk/Game/7').status==403
 t.reload()
 t.locator('form').filter(has_text=address).get_by_text('Approve').click()
 u.goto(url)
 assert 'Jamie' in u.locator('h1').inner_text()
 assert u.locator('.poll').is_visible()
 assert not u.locator('a[href="/Club/Create"]').count()
 u.goto(url+'Club/Create')
 assert u.locator('.poll').is_visible()
 t.reload()
 t.once('dialog',lambda d:d.accept())
 t.locator('[data-member="Jamie"] .danger').click()
 u.goto(url)
 assert 'Access is unavailable' in u.locator('main').inner_text()
 assert u.goto(url+'Desk/Game/7').status==403
 t.locator('[data-member="Jamie"]').get_by_text("Restore").click()
 u.goto(url)
 print('member',u.locator('h1').inner_text())
 u.locator('.poll .glass').click()
 u.wait_for_selector('.poll .chosen')
 assert 'No' in u.locator('.poll .chosen').inner_text()
 u.reload()
 assert 'No' in u.locator('.poll .chosen').inner_text()
 u.locator('.poll .lime').click()
 u.wait_for_selector('.poll form [name=join][value=False]',state='attached')
 assert 'Yes' in u.locator('.poll .chosen').inner_text()
 u.locator('.poll form button').click()
 u.get_by_text('Cancel registration',exact=True).click()
 u.wait_for_selector('.poll form [name=join][value=True]',state='attached')
 assert u.goto(url+'Ops/Index?club=1').status==403
 assert u.request.post(url+'Desk/Register/7',form={'join':'true'}).status==400
 t.locator('.subtabs').get_by_text('Games').click()
 t.locator('a[href*="Roster"]').first.click()
 original=t.url.split("/")[-1]
 assert not t.locator('[value="Assign"], [value="Add team"], select[name=squad]').count()
 t.get_by_text('Publish teams').click()
 print('publish',t.locator('#feedback').inner_text())
 t.goto(url+'Ops/Index?club=1')
 t.get_by_text("Duplicate",exact=True).first.click()
 print('duplicate',t.locator('h1').inner_text(),t.locator('#Id').input_value())
 assert t.locator("#Id").input_value()=="0"
 t.fill('#Title','Practice game')
 t.select_option('#PlayersPerSide','9')
 assert t.input_value('#Capacity')=='18'
 t.select_option('#PlayersPerSide','11')
 assert t.input_value('#Capacity')=='22'
 t.fill('#Capacity','26')
 t.get_by_text("Publish game",exact=True).click()
 print(t.locator('body').inner_text()[:180])
 assert not t.url.endswith("/"+original)
 assert "11v11" in t.locator('.facts').inner_text()
 assert "0 / 26" in t.locator('.capacity').inner_text()
 t.goto(url+"Desk/Game/"+original)
 assert t.locator(".hero h2").inner_text()=="Sunday Pickup"
 assert "25 / 28" in t.locator(".capacity").inner_text()
 t.goto(url+'Desk/Profile?club=1')
 t.get_by_text('Manage sign-in').click()
 print("account",t.locator('body').inner_text()[:120])
 u.goto(url+'Desk/Profile?club=1')
 u.locator('.account').click()
 u.get_by_role('button',name='Sign out').click()
 u.goto(url+'Identity/Account/ForgotPassword')
 u.locator('input[type=email]').fill(address)
 u.locator('main button[type=submit]').click()
 print("forgot",u.locator('body').inner_text()[:110])
 u.goto(message())
 u.locator('input[type=email]').fill(address)
 pwd=secrets.token_urlsafe(15)+'Xzk!23'
 for field in u.locator('input[type=password]').all():field.fill(pwd)
 u.locator('main button[type=submit]').click()
 print("reset",u.locator('body').inner_text()[:135])
 u.goto(url+'Identity/Account/Login')
 u.fill('#Email',address);u.fill('#Password',pwd)
 u.get_by_role('button',name='Sign in',exact=True).click()
 assert 'Jamie' in u.locator('h1').inner_text()
 assert u.locator('link[rel="manifest"], link[rel="apple-touch-icon"]').count()==0
 assert u.evaluate('navigator.serviceWorker.getRegistrations().then(items=>items.length)')==0
 assert u.locator('nav').is_visible()
 print('Browser checks passed')
