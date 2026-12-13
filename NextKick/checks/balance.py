"""Run after checks/captains.py on a disposable demo. Changes the midweek game only."""
import shutil
from fixtures import demo_games
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    base = 'http://127.0.0.1:5055/'
    page = browser.new_page(viewport={'width':390,'height':850})
    page.set_default_timeout(12000)
    page.goto(base)
    pickup, midweek, previous = demo_games(page, base)
    page.goto(base+'Desk/Game/'+midweek)
    expect(page.locator('button[value=Balance]')).to_have_count(0)
    page.locator('.account').click()
    page.get_by_text('Try organizer view').click()
    page.goto(base+'Desk/Game/'+midweek)
    page.locator('nav').get_by_text('Teams').click()
    selector=page.locator('#team-game')
    expect(selector).to_have_value(midweek)
    selector.select_option(pickup)
    expect(selector).to_have_value(pickup)
    page.wait_for_url('**&game='+pickup)
    revision=page.locator('#lineups').get_attribute('data-revision')
    assert revision
    selector.select_option(midweek)
    page.wait_for_url('**&game='+midweek)
    if page.locator('[value=Balance]').get_attribute('data-ask'):
        page.once('dialog',lambda dialog:dialog.accept())
    page.click('[value=Balance]')
    expect(page.locator('.lineup')).to_have_count(2)
    for side in page.locator('.lineup').all():
        expect(side.locator('.marker')).to_have_count(14)
    page.select_option('[name=first]',index=1)
    page.select_option('[name=second]',index=2)
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_text('Start draft').click()
    expect(page.locator('.pool .recent')).to_have_count(26)
    page.once('dialog',lambda dialog:dialog.dismiss())
    page.click('[value=Balance]')
    expect(page.locator('.pool .recent')).to_have_count(26)
    page.once('dialog',lambda dialog:dialog.accept())
    page.click('[value=Balance]')
    expect(page.locator('.marker')).to_have_count(28)
    page.locator('nav').get_by_text('Teams').click()
    expect(selector).to_have_value(midweek)
    selector.select_option(pickup)
    expect(page.locator('#lineups')).to_have_attribute('data-revision',revision)
    for width in (320,390,768,1366):
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth')<=width
    print('Per-game balancing passed')
