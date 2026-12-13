"""Visual and keyboard checks against the local Development demo only."""
import shutil
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:5055/'
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True, timeout=90000)
    page = browser.new_page(viewport={'width':1366,'height':900})
    page.set_default_timeout(20000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    def check(route, name):
        response = page.goto(base+route)
        assert response.ok, (name,response.status)
        page.evaluate('document.fonts.ready')
        for width in (1366, 768, 390, 320):
            page.set_viewport_size({'width':width,'height':900})
            if width in (1366,390):
                page.screenshot(path=f'/tmp/ovs-{name}-{width}.jpg',quality=85)
            overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
            if overflow>0: errors.append((name,width,overflow))
        print(name,'checked',flush=True)
    page.context.add_cookies([{'name':'demo-seen','value':'1','url':base}])
    check('', 'landing')
    expect(page.locator('.welcome')).to_be_visible()
    page.keyboard.press('Tab')
    expect(page.locator('.skip')).to_be_focused()
    page.click('#language')
    expect(page.locator('html')).to_have_attribute('lang','vi')
    page.emulate_media(color_scheme='dark')
    check('Identity/Account/Login','login')
    page.fill('#Password','sample')
    page.click('button.reveal')
    expect(page.locator('#Password')).to_have_attribute('type','text')
    page.click('button.reveal')
    expect(page.locator('#Password')).to_have_attribute('type','password')
    check('Identity/Account/Register','register')
    check('Desk/Faq','faq')
    page.click('#language')
    expect(page.locator('html')).to_have_attribute('lang','en')
    page.emulate_media(color_scheme='light')
    page.locator('.account').click()
    page.get_by_text('Try organizer view').click()
    page.wait_for_selector('nav')
    for route in ('Desk/Index','Desk/Games','Desk/Teams','Desk/Profile','Ops/Index','Ops/Edit','Desk/Inbox','Ops/Index?tab=members'):
        check(route+('&' if '?' in route else '?')+'club=1',route.replace('/','-').split('?')[0]+('Members' if '?' in route else ''))
    page.locator('.account').click()
    page.get_by_text('Try member view').click()
    page.wait_for_selector('nav')
    check('Desk/Index?club=1','member')
    expect(page.locator('header nav a')).to_have_count(4)
    browser.close()
    assert not errors, errors
