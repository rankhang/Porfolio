"""Run after smoke.py against the same disposable demo."""
import shutil
from fixtures import demo_games
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    page = browser.new_page(viewport={'width': 390, 'height': 850})
    page.set_default_timeout(8000)
    base = 'http://127.0.0.1:5055/'
    page.on('dialog', lambda dialog: dialog.accept())
    page.on('pageerror', lambda error: print('Error', error))
    page.goto(base)
    pickup, midweek, previous = demo_games(page, base)
    page.goto(base + 'Desk/Game/'+pickup)
    if page.locator('button.lime').count():
        page.locator('button.lime').first.click()
    expect(page.locator('.poll .chosen')).to_contain_text('Yes')
    for names in ('An Vu\nBao Tran', 'Chi Le'):
        page.click('.guest-request summary')
        field = page.locator('.guest-request textarea')
        field.focus()
        expect(field).to_be_focused()
        field.fill(names)
        page.click('button[value=Request]')
    rows = page.locator('.guest-entry')
    expect(rows).to_have_count(3)
    page.locator('.account').click()
    page.get_by_text('Try organizer view').click()
    page.goto(base + 'Ops/Roster/'+pickup)
    for name in ['Bao Tran', 'An Vu', 'Chi Le']:
        page.locator('form.recent').filter(has_text=name).locator('[value=Approve]').click()
    page.locator('.account').click()
    page.get_by_text('Try member view').click()
    page.goto(base + 'Desk/Game/'+pickup)
    expect(rows.filter(has_text='Confirmed')).to_have_count(2)
    expect(rows.filter(has_text='Chi Le')).to_contain_text('Waitlisted')
    rows.filter(has_text='Bao Tran').locator('button').click()
    expect(rows).to_have_count(2)
    expect(rows.filter(has_text='Chi Le')).to_contain_text('Confirmed')
    page.click('#language')
    expect(page.locator('.guest-request summary')).to_have_text('Mời thêm khách')
    for width in (320, 390, 768, 1280):
        page.set_viewport_size({'width': width, 'height': 850})
        assert page.evaluate('document.documentElement.scrollWidth') <= width
    print('Guest browser checks passed')
