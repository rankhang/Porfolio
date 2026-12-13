"""Exercise an organizer's roster on a disposable demo."""
import shutil
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:5055/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    page = browser.new_page(viewport={'width':390,'height':850})
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.goto(base)
    page.click('.account')
    page.get_by_text('Try organizer view').click()
    page.goto(base+'Ops/Edit?club=1')
    page.fill('#Title','Roster check')
    page.click('[value=Publish]')
    page.get_by_text('Manage roster →').click()
    expect(page.locator('#team-state, #skills, [value=Balance]')).to_have_count(0)
    for name in ['Alex Rivera','Jordan Lee','Ben Taylor','Ana Cruz']:
        page.select_option('.roster-add select',label=name)
        page.click('[value=Add]')
        expect(page.locator('.roster-player').filter(has_text=name)).to_be_visible()
    expect(page.locator('[value="Add team"],[value=Assign],[name=squad]')).to_have_count(0)
    expect(page.locator('#skills select').first).to_be_hidden()
    page.locator('#skills summary').press('Enter')
    page.locator('#skills select').first.select_option('4')
    page.locator('#skills button').first.click()
    expect(page.locator('#skills[open] select').first).to_have_value('4')
    page.locator('.roster-links a[href="#team-setup"]').press('Enter')
    captain = page.select_option('[name=first]',label='Alex Rivera')[0]
    expect(page.locator(f'[name=second] option[value="{captain}"]')).to_have_js_property('disabled',True)
    page.locator('[value=Balance]').press('Enter')
    expect(page.locator('.lineup h2')).to_have_text(['Red','Blue'])
    expect(page.locator('.roster-side')).to_have_count(4)
    page.click('[value=Publish]')
    expect(page.locator('#team-state small')).to_have_text('Published')
    page.locator('.marker').first.press('ArrowRight')
    expect(page.locator('#team-state small')).to_have_text('Unpublished')
    expect(page.locator('[value=Publish]')).to_be_visible()
    for lang in ['en','vi']:
        if lang=='vi':
            page.click('#language')
            page.wait_for_selector('html[lang=vi]')
            expect(page.locator('#team-setup h2')).to_have_text('Chia đội')
        for width in [320,390,768,1366]:
            page.set_viewport_size({'width':width,'height':850})
            assert page.evaluate('document.documentElement.scrollWidth')<=width,(lang,width)
    page.locator('[value=Remove]').first.click()
    expect(page.locator('.roster-player')).to_have_count(3)
    assert not errors, errors
    print('Roster, skills, team selection, publishing and mobile layouts passed')
    browser.close()
