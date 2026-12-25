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
        page.locator("#min").focus()
        page.keyboard.press("Escape")
        assert page.locator("[aria-pressed=true]").count() == 1
        page.locator("#results button").last.focus()
        page.keyboard.press("Escape")
        assert page.locator("[aria-pressed=true]").count() == 0
        assert page.locator("#results button").count() == 3
        assert page.inner_text("#status") == "3 findings"
        assert page.is_hidden("#exportCase")
        assert page.locator("#results button").last.evaluate("node => node === document.activeElement")
        page.locator("#results button").last.click()
        with page.expect_download() as example:
            page.click("#exportCase")
        scene = json.loads(example.value.path().read_text())
        assert [a["id"] for a in scene["items"]] == ["Control1", "Control2"]
        assert "Dodge" not in json.dumps(scene)
        with page.expect_download() as result:
            page.click("#save")
        assert len(json.loads(result.value.path().read_text())["findings"]) == 3
        page.click("#pin")
        page.click("#clean")
        assert "3 resolved" in page.inner_text("#changes")
        assert page.is_hidden("#exportCase")
        with page.expect_download() as compared:
            page.click("#save")
        exported = compared.value.path()
        assert len(json.loads(exported.read_text())["comparison"]["resolved"]) == 3
        page.set_input_files("#file", str(Path(__file__).resolve().parents[1] / "demo.json"))
        page.wait_for_function("document.querySelector('#changes').textContent.includes('3 unchanged')")
        page.set_input_files("#file", str(exported))
        page.wait_for_function("document.querySelector('#changes').textContent.includes('3 resolved')")
        page.set_input_files("#file", {"name":"broken.json","mimeType":"application/json","buffer":b'{"id":PRIVATE_MARKER}'})
        page.wait_for_function("document.querySelector('#error').textContent.includes('File not loaded')")
        assert "Invalid JSON" in page.inner_text("#error")
        assert "PRIVATE" not in page.inner_text("#error")
        page.click("#clear")
        assert page.inner_text("#changes") == ""
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.inner_text("#status") == "0 findings"
        page.click("summary")
        page.fill("#source", "\ufeff" + exported.read_text())
        page.click("#run")
        assert page.inner_text("#status") == "0 findings"
        assert page.inner_text("#changes") == ""
        capture = json.loads(page.input_value("#source"))
        assert capture == json.loads(exported.read_text())["scene"]
        line = "19:34:10.725  " + json.dumps(capture) + "  -  Client - Capture:42"
        page.fill("#source", line)
        page.click("#run")
        assert page.inner_text("#status") == "0 findings"
        assert json.loads(page.input_value("#source")) == capture
        page.fill("#source", line + "\n" + line)
        page.click("#run")
        assert page.is_disabled("#save")
        assert "one complete capture" in page.inner_text("#error")
        page.fill("#source", "INVALID")
        page.click("#run")
        assert page.is_disabled("#save")
        page.click("#sample")
        assert page.inner_text("#status") == "3 findings"
        buttons = page.locator("#results button")
        buttons.last.click()
        page.focus("#exportCase")
        page.keyboard.press("Escape")
        assert page.is_hidden("#exportCase")
        assert buttons.last.evaluate("node => node === document.activeElement")

        dense = {"width": 320, "height": 240, "items": [
            {"id": f"Pad{i:02}", "x": 20, "y": 20, "w": 50, "h": 50} for i in range(15)
        ]}
        page.set_input_files("#file", {"name": "dense.json", "mimeType": "application/json",
                                       "buffer": json.dumps(dense).encode()})
        page.wait_for_function("document.querySelector('#status').textContent === '105 findings'")
        assert buttons.count() == 50 and page.is_disabled("#prev")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.click("#next")
        page.click("#next")
        assert page.inner_text("#range") == "101–105 of 105"
        assert buttons.count() == 5 and page.is_disabled("#next")
        assert buttons.first.evaluate("node => node === document.activeElement")
        assert "Pad13 + Pad14" in buttons.last.inner_text()
        buttons.last.click()
        assert page.is_visible("#exportCase")
        page.fill("#filter", "pAD14")
        assert page.is_hidden("#exportCase") and buttons.count() == 14
        page.fill("#filter", "missing")
        assert "No matches" in page.inner_text("#range")
        assert page.inner_text("#status") == "105 findings"
        with page.expect_download() as full:
            page.click("#save")
        assert len(json.loads(full.value.path().read_text())["findings"]) == 105
        page.fill("#filter", "")
        assert page.inner_text("#range") == "1–50 of 105"
        assert not errors, errors
        print(width, "passed")
    browser.close()
