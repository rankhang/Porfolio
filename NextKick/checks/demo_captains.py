"""Run on the isolated demo after smoke.py. Changes the draft for Sunday Pickup."""
import shutil
from fixtures import demo_games
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    page = browser.new_page(viewport={'width': 390, 'height': 860})
    page.set_default_timeout(10000)
    base = 'http://127.0.0.1:5055/'
    page.goto(base)
    pickup, midweek, previous = demo_games(page, base)
    page.locator('.account').click()
    page.get_by_text('Try organizer view').click()
    page.goto(base+'Ops/Roster/'+pickup)
    page.select_option('[name=first]', label='Marcus Cole')
    page.select_option('[name=second]', label='Lee Miles')
    page.once('dialog', lambda d: d.accept())
    page.get_by_text('Start draft').click()
    switch = page.locator('.demo-switch button')
    expect(switch).to_have_text(['Play as Marcus Cole', 'Play as Lee Miles'])
    expect(page.locator('.draft-turn h2')).to_contain_text('Marcus Cole')
    expect(page.locator('.pool button')).to_have_count(0)
    switch.first.focus()
    switch.first.press('Enter')
    expect(page.locator('.draft-turn h2')).to_have_text('Your turn')
    total = page.locator('.pool .recent').count()
    page.locator('.pool button').first.click()
    expect(page.locator('.draft-turn h2')).to_contain_text('Lee Miles')
    expect(page.locator('.pool button')).to_have_count(0)
    page.click('#language')
    expect(switch.last).to_have_text('Thử vai Lee Miles')
    switch.last.click()
    expect(page.locator('.pool button')).to_have_count(total-1)
    page.locator('.pool button').first.click()
    expect(page.locator('.draft-turn h2')).to_contain_text('Marcus Cole')
    for width in (320,390,768,1366):
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth') <= width
    print('Demo captain switching passed')
