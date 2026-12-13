"""Run last against a disposable Orlando demo. Creates an in-progress game."""
from datetime import datetime, timedelta
import secrets
import shutil
from fixtures import demo_games
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:5055/'
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    member, admin = [browser.new_page(viewport={'width':390,'height':850}) for _ in range(2)]
    for tab in [member, admin]:
        tab.set_default_timeout(6500)
        tab.on('pageerror', lambda e: errors.append(str(e)))
        tab.on('response', lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
        tab.goto(base)
    pickup, midweek, previous = demo_games(admin, base)
    admin.locator('.account').click()
    admin.get_by_text('Try organizer view').click()
    for tab, count, path, field in [(member,4,'Desk/Profile','Photo'),(admin,5,'Club/Create/1','Logo')]:
        links = tab.locator('header nav a')
        expect(links).to_have_count(count)
        for i in range(1,count):
            links.nth(i).focus()
            tab.keyboard.press('Enter')
            expect(links.nth(i)).to_have_attribute('aria-current','page')
        tab.goto(base+path)
        tab.fill('#'+field,'http://example.invalid/photo')
        tab.click('main form button.primary')
        expect(tab.locator('.validation-summary-errors')).to_be_visible()
        expect(links.nth(count-1)).to_have_attribute('aria-current','page')
        if tab==member:
            expect(tab.locator('#history')).to_be_visible()
        tab.locator('.account').click()
        tab.click('#mode')
        tab.click('header a[href*="Inbox"]')
        expect(tab.locator('html')).to_have_attribute('data-bs-theme','dark')
        tab.get_by_text('Mark all read').click()
        expect(tab.locator('header .icon em')).to_have_count(0)
    print('Keyboard, validation, theme and inbox passed')
    paths = ['','Desk/Games','Desk/Teams','Desk/Game/'+pickup,'Desk/Inbox','Desk/Profile','Desk/Faq',
             'Ops/Index?club=1','Ops/Index?club=1&tab=members','Ops/Index?club=1&tab=audit',
             'Ops/Edit?club=1','Ops/Roster/'+pickup,'Club/Create/1','Identity/Account/Manage']
    for lang in ['en','vi']:
        if lang=='vi':
            admin.click('#language')
        for path in paths:
            admin.goto(base+path)
            expect(admin.locator('html')).to_have_attribute('lang',lang)
            for w in [320,390,768,1024,1366]:
                admin.set_viewport_size({'width':w,'height':850})
                width = admin.evaluate('document.documentElement.scrollWidth')
                if width>w:
                    errors.append((path,lang,w,width))
        print(lang, errors)
    admin.click('#language')
    admin.goto(base+'Desk/Teams?club=1&game='+previous)
    expect(admin).to_have_url(base+'Desk/Game/'+previous)
    admin.goto(base+'Ops/Edit?club=1')
    title = 'Live '+secrets.token_hex(4)
    admin.fill('#Title',title)
    admin.click('[value=Publish]')
    admin.wait_for_url('**/Desk/Game/*')
    game = admin.url.split('/')[-1]
    for tab in [member, admin]:
        tab.goto(base+'Desk/Game/'+game)
        tab.click('.poll button.lime')
        expect(tab.locator('.poll .chosen')).to_contain_text('Yes')
    admin.click('[value=Balance]')
    teams = base+'Desk/Teams?club=1&game='+game
    member.goto(teams)
    expect(member.locator('.marker')).to_have_count(2)
    admin.goto(base+'Ops/Edit/'+game+'?club=1')
    admin.locator('#game-form summary').first.click()
    now = datetime.now(ZoneInfo('America/New_York'))
    for field,minutes in [('Start',-30),('End',80),('Opens',-240),('Closes',-90)]:
        admin.fill('#'+field,(now+timedelta(minutes=minutes)).strftime('%Y-%m-%dT%H:%M'))
    admin.click('[value=Update]')
    admin.wait_for_url('**/Desk/Game/*')
    expect(member.locator('#lineups .badge2')).to_have_text('Live',timeout=14000)
    expect(member.locator('.marker')).to_have_count(2)
    admin.get_by_text('View formations',exact=True).click()
    expect(admin.locator('.pitch-panel')).to_have_count(2)
    expect(admin.locator('.move-form, [value=Balance]')).to_have_count(0)
    admin.goto(base+'Ops/Roster/'+game)
    expect(admin.locator('[value=Remove], [value=Promote], [value=Balance]')).to_have_count(0)
    member.goto(base)
    expect(member.locator('.hero')).to_contain_text('IN PROGRESS')
    member.goto(base+'Desk/Teams?club=1&game='+game)
    expect(member.locator('#lineups')).to_contain_text(title)
    expect(member.locator('#lineups form')).to_have_count(0)
    assert not errors, errors
    print('Navigation, responsive layouts and live games passed')
    browser.close()
