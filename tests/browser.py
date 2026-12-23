"""Optional smoke test with Playwright and Chromium."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (1280, 375):
        page = browser.new_page(viewport={"width": width, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto((Path(__file__).resolve().parents[1] / "index.html").as_uri())
        assert page.inner_text("#status") == "3 findings"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator("#results button").last.click()
        assert page.locator("[aria-pressed=true]").count() == 1
        with page.expect_download() as result:
            page.click("#save")
        assert len(json.loads(result.value.path().read_text())["findings"]) == 3
        page.click("#clean")
        assert page.inner_text("#status") == "0 findings"
        page.click("summary")
        page.fill("#source", "INVALID")
        page.click("#run")
        assert page.is_disabled("#save")
        page.click("#sample")
        assert page.inner_text("#status") == "3 findings"
        assert not errors, errors
        print(width, "passed")
    browser.close()
