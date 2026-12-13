"""Run on a disposable Development demo only. Creates a game and picks both sides."""
import shutil
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    base = 'http://127.0.0.1:5055/'
    a = browser.new_page(viewport={'width':390,'height':880})
    b = browser.new_page(viewport={'width':1280,'height':900})
    for page in [a,b]:
        page.set_default_timeout(10000)
        page.on('pageerror', lambda error: print('Error', error))
        page.on('dialog', lambda dialog: dialog.accept())
        page.goto(base)
    b.locator('.account').click()
    b.get_by_text('Try organizer view').click()
    b.goto(base+'Ops/Edit?club=1')
    b.fill('#Title','Captain Draft Night')
    b.fill('#Capacity','14')
    b.click('#game-form button.primary')
    b.get_by_text('Manage roster →').click()
    print('Created',b.url)
    for name in ['Alex Rivera','Jordan Lee','Ana Cruz','Ben Taylor','Diego Silva','Ari Stone','Liam Reed','Chloe King','Mateo Ortiz','Kai Jones']:
        b.locator('select[name=member]').select_option(label=name)
        b.click('button[value=Add]')
        expect(b.locator('select[name=first]')).to_be_visible() if name=='Jordan Lee' else None
    expect(b.locator("label").filter(has_text="First pick")).to_contain_text("First pick · Red")
    expect(b.locator("label").filter(has_text="Second pick")).to_contain_text("Second pick · Blue")
    b.select_option('[name=first]', label='Alex Rivera')
    b.select_option('[name=second]', label='Jordan Lee')
    b.get_by_text('Start draft').click()
    expect(b.locator('.pool .recent')).to_have_count(8)
    print('Room',b.url)
    a.goto(b.url)
    expect(a.locator('.pool button')).to_have_count(8)
    expect(b.locator('.pool button')).to_have_count(0)
    for width in [320,390,768,1366]:
        a.set_viewport_size({'width':width,'height':850})
        assert a.evaluate('document.documentElement.scrollWidth')<=width
    a.set_viewport_size({'width':390,'height':850})
    for i in range(8):
        current,waiting = (a,b) if i%2==0 else (b,a)
        expect(current.locator('.pool button')).to_have_count(8-i,timeout=10000)
        expect(waiting.locator('.pool button')).to_have_count(0)
        button=current.locator('.pool button').first
        button.focus()
        expect(button).to_be_focused()
        button.press('Enter')
        expect(current.locator('.pool button')).to_have_count(0)
        print('Pick',i+1)
    for page in [a,b]:
        expect(page.locator('.draft-turn h2')).to_have_text('All players picked',timeout=10000)
        expect(page.locator('.draft-sides section').first.locator('.recent')).to_have_count(5)
    b.get_by_text('Review and publish').click()
    b.click('button[value=Publish]')
    expect(a.locator('#draft-room h2').first).to_have_text('Draft closed',timeout=10000)
    print('Draft checks passed')
