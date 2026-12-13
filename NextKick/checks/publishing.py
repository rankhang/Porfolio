"""Run against a disposable Development demo."""
import secrets
import shutil
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:5055/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    admin, member = [browser.new_page(viewport={'width':390,'height':850}) for _ in range(2)]
    for tab in [admin, member]:
        tab.set_default_timeout(8000)
        tab.goto(base)
    admin.locator('.account').click()
    admin.get_by_text('Try organizer view').click()
    admin.goto(base+'Ops/Edit?club=1')
    assert not admin.locator('[name=Status]').count()
    title='Draft '+secrets.token_hex(4)
    admin.fill('#Title', title)
    admin.check('#Weekly')
    for w in [320,390,768,1366]:
        admin.set_viewport_size({'width':w,'height':850})
        assert admin.evaluate('document.documentElement.scrollWidth')<=w
    admin.locator('[value=Draft]').focus()
    admin.keyboard.press('Enter')
    row=admin.locator('.manage-game').filter(has_text=title)
    expect(row).to_have_count(1)
    member.goto(base+'Desk/Games?club=1')
    expect(member.get_by_text(title)).to_have_count(0)
    row.get_by_text('Edit',exact=True).click()
    expect(admin.locator('#Weekly')).to_be_checked()
    admin.locator('[value=Publish]').click()
    admin.wait_for_url('**/Desk/Game/*')
    game=admin.url
    member.goto(game)
    expect(member.locator('.hero')).to_contain_text(title)
    member.goto(base+'Desk/Inbox?club=1')
    expect(member.get_by_text(title).first).to_be_visible()
    admin.goto(base+'Ops/Index?club=1')
    expect(row).to_have_count(5)
    row.first.get_by_text('Edit',exact=True).click()
    expect(admin.locator('[value=Update]')).to_be_visible()
    expect(admin.locator('[value=Draft]')).to_have_count(0)
    admin.fill('#Venue','Orlando Field')
    admin.locator('[value=Update]').click()
    expect(admin.locator('.hero')).to_contain_text('Orlando Field')
    admin.goto(base+'Ops/Index?club=1')
    row.first.get_by_text('Edit',exact=True).click()
    admin.once('dialog',lambda dialog:dialog.dismiss())
    admin.get_by_text('Cancel game',exact=True).click()
    expect(admin.locator('#game-form')).to_be_visible()
    admin.once('dialog',lambda dialog:dialog.accept())
    admin.get_by_text('Cancel game',exact=True).click()
    expect(admin.locator('section .manage-game').filter(has_text=title)).to_have_count(4)
    member.goto(game)
    expect(member.locator('.hero')).to_contain_text('Cancelled')
    print('Publishing, editing and cancellation passed')
