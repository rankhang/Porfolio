"""Run against a disposable Development demo. Creates a pending registration."""
import secrets
import shutil
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:5055/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'), chromium_sandbox=True)
    page = browser.new_page(viewport={'width':390,'height':850})
    page.set_default_timeout(6000)
    page.goto(base+'Desk/Faq')
    expect(page.locator('nav')).to_have_count(0)
    page.goto(base+'Identity/Account/Register')
    page.fill('#Display','FAQ tester')
    page.fill('#Email',secrets.token_hex(8)+'@example.invalid')
    page.fill('#Password',secrets.token_hex(8))
    page.locator('main button[type=submit]').click()
    page.locator('main a[href="/Desk/Faq"]').click()
    expect(page.locator('nav')).to_have_count(0)
    expect(page.locator('.faq summary')).to_have_count(14)
    page = browser.new_page(viewport={'width':390,'height':850})
    page.goto(base)
    page.locator('nav a[href*="/Desk/Games"]').click()
    page.locator('main a[href="/Desk/Faq"]').click()
    page.locator('a[href="#attendance"]').click()
    question=page.locator('#attendance summary').first
    question.focus()
    question.press('Enter')
    expect(page.locator('#attendance p').first).to_be_visible()
    question.press('Space')
    expect(page.locator('#attendance p').first).not_to_be_visible()
    english=page.locator('.faq summary,.faq p,.faq h2,.faq-topics a').all_text_contents()
    for lang in ['en','vi']:
        if lang=='vi':
            page.click('#language')
            page.wait_for_selector('html[lang=vi]')
            translated=page.locator('.faq summary,.faq p,.faq h2,.faq-topics a').all_text_contents()
            assert len(english)==len(translated)
            assert all(a.strip()!=b.strip() for a,b in zip(english,translated))
        for width in [320,390,768,1366]:
            page.set_viewport_size({'width':width,'height':850})
            assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.locator('.account').click()
    expect(page.locator('.dropdown-menu a[href="/Desk/Faq"]')).to_be_visible()
    print('FAQ browser checks passed')
