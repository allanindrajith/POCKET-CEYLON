"""Python Playwright regression. Run after building the web and standalone targets."""
import os
import browser as h
from browser import web, standalone, expect, sync_playwright, read

h.errors, h.external = [], []
expect.set_options(timeout=60000)

def exercise(b, url, width, height):
    p = h.open_page(b, url, width=width, height=height)
    p.set_default_timeout(60000)
    loc = p.locator
    if width > 500:
        p.keyboard.press('/')
    else:
        loc('.quickLaunch button').first.click()
    loc('.qField input').fill('sigirya')
    expect(loc('.qHeading')).to_contain_text('Did you mean')
    loc('.qField input').fill('Sembuwatta')
    expect(loc('.qRow').first).to_contain_text('Sembuwaththa')
    loc('.qRow .savePc').first.click()
    loc('.pcTabs button').last.click()
    expect(loc('.qRow')).to_have_count(1)
    loc('.pcTabs button').nth(1).click()
    loc('.qGrid button').first.click()
    expect(loc('.pcBreakdown span').first).to_be_visible()
    loc('.pcTripVisits button').first.click()
    expect(loc('.pcBreakdown span').first).to_be_visible()
    loc('.pcGold').click()
    expect(loc('.routeSummary').first).to_be_visible()
    assert len(read(p)['stops']) == 2
    loc('.brand').click()
    loc('.quickLaunch button').first.click()
    loc('.qRibbon button').first.click()
    expect(loc('.browseCount')).to_contain_text('150')
    loc('.browse4 .pcField input').fill('සෙම්බුවත්ත')
    loc('.browse4 .rowmain').first.click()
    expect(loc('.placeH')).to_contain_text('Sembuwaththa')
    expect(loc('.diorama.done').first).to_be_visible()
    assert not h.errors and not h.external, (h.errors, h.external)
    print('Passed at', width, height)
    p.close()

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),
                               args=['--disable-webgl','--disable-dev-shm-usage'])
        exercise(b,web+'/',1366,800)
        exercise(b,standalone,390,844)
        b.close()
