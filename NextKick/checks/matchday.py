"""Run after smoke and captain checks on a disposable demo database."""
import shutil
from fixtures import demo_games
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    base = 'http://127.0.0.1:5055/'
    admin, member = [browser.new_page(viewport={'width':390,'height':850}) for _ in range(2)]
    for page in [admin, member]:
        page.set_default_timeout(11000)
        page.on('dialog', lambda dialog: dialog.accept())
        page.on('pageerror', lambda error: print('Page error', error))
        page.goto(base)
    pickup, midweek, previous = demo_games(admin, base)
    admin.locator('.account').click()
    admin.get_by_text('Try organizer view').click()
    game='Desk/Teams?club=1&game='+pickup
    member.goto(base+game)
    admin.goto(base+game)
    side=admin.locator('.lineup').first
    side.locator('.kit summary').click()
    side.locator('[name=jersey]').select_option('White')
    side.get_by_text('Save color').click()
    expect(member.locator('.shirt').first).to_contain_text('White',timeout=15000)
    side.locator('.kit summary').click()
    side.locator('[name=shape]').select_option('3-3-2')
    side.get_by_text('Apply formation').click()
    expect(side.locator('.marker')).to_have_count(9)
    expect(member.locator('.lineup').first.locator('.marker')).to_have_count(9,timeout=15000)
    print('Live update and presets passed')
    admin.goto(base+'Ops/Roster/'+pickup)
    assert not admin.locator('#expenses').count()
    admin.goto(base+'Ops/Roster/'+previous)
    editor=admin.locator('#result')
    editor.locator('[name^=scores]').first.fill('3')
    editor.locator('[name^=scores]').last.fill('1')
    editor.locator('summary').click()
    editor.locator('[name^=goals]').first.fill('1')
    editor.locator('[name^=assists]').nth(1).fill('1')
    editor.locator('button').click()
    expect(editor.get_by_text('View result')).to_be_visible()
    member.goto(base+'Desk/Game/'+previous)
    expect(member.locator('.scoreboard')).to_contain_text('3 – 1')
    member.locator('#result select').select_option(index=1)
    member.locator('#result button').click()
    expect(member.locator('#result')).to_contain_text('Update vote')
    print('Results and votes passed')
    for path in ['Desk/Game/'+previous,'Desk/Games?club=1','Desk/Profile?club=1',game,'Ops/Roster/'+previous]:
        tab=admin if path.startswith('Ops') else member
        tab.goto(base+path)
        if tab.locator('#statistics').count():
            tab.locator('#statistics summary').click()
            expect(tab.locator('.stat-table tbody tr')).to_have_count(28)
        if tab.locator('.kit summary').count():tab.locator('.kit summary').first.click()
        for w in [320,390,768,1366]:
            tab.set_viewport_size({'width':w,'height':850})
            assert tab.evaluate('document.documentElement.scrollWidth')<=w,(path,w)
    print('Stats and responsive layouts passed')
    from datetime import datetime, timedelta
    from zoneinfo import ZoneInfo
    now=datetime.now(ZoneInfo('America/New_York'))
    admin.goto(base+'Ops/Edit?club=1')
    admin.fill('#Title','Voting deadline test')
    admin.locator('#game-form summary').first.click()
    for field,minutes in [('Start',85),('End',205),('Opens',-30),('Closes',35)]:
        admin.fill('#'+field,(now+timedelta(minutes=minutes)).strftime('%Y-%m-%dT%H:%M'))
    admin.get_by_text('Publish game',exact=True).click()
    admin.wait_for_url('**/Desk/Game/*')
    member.goto(admin.url)
    member.locator('.poll button.lime').click()
    expect(member.locator('.vote-time')).to_contain_text('Voting closes')
    member.get_by_text('Yes, I’m still in',exact=True).click()
    expect(member.locator('.hero')).to_contain_text('✓ Reconfirmed')
    admin.get_by_text('Manage roster →').click()
    expect(admin.locator('summary').filter(has_text='Reconfirmed')).to_contain_text('1 / 1')
    member.click('#language')
    member.wait_for_selector('html[lang=vi]')
    expect(member.locator('.hero')).to_contain_text('Đã xác nhận lại')
    member.goto(base+'Desk/Game/'+previous)
    expect(member.locator('#result')).to_contain_text('Cầu thủ xuất sắc nhất trận')
    print('Reconfirmation and Vietnamese passed')
