# HudSweep

Catch layout regressions in Roblox HUDs before shipping a new screen. Compare real screen snapshots locally or run the same geometry checks in CI. No account, build step or web server required.

![Before and after diagram of the sample HUD showing all three warnings resolved](demo.svg)

## Try it in a minute

[Download the project ZIP](https://github.com/17BlackMVP/HudSweep/archive/refs/heads/main.zip) and extract it. Open **index.html** in a desktop browser. The demo works offline without Roblox Studio or Node.js.

| Demo control | Problem | Fix shown in the second layout |
| --- | --- | --- |
| Health | Extends 12 px past the left safe edge | Moves right, inside the safe area |
| Bag | Measures 36 × 36 px | Grows to 46 × 46 px |
| Dodge and Attack | Overlap by 19 × 55 px | Dodge moves left, leaving a 13 px gap |

Select the overlap to highlight both controls. Choose **Pin baseline**, then **Fixed demo**. At default settings the comparison shows three resolved findings and no missing controls.

## Compare captures in your browser

Use **Open JSON** for a capture or exported HudSweep report up to 2 MiB. A report loads its scene with the current inspector settings. Pin the first layout and open the second. Use matching viewport dimensions, safe areas and stable control names. Both layouts use the same thresholds. The baseline stays in memory until cleared, replaced or the page closes.

Search by control name or rule (for example, `Dodge` or `overlap`). Search covers every finding, with 50 results per page. **Export report** includes all findings even when a filter is active. Select a finding to highlight its controls. Press **Escape** outside a text or number field to clear the highlight.

Look for missing controls before counting fixes. A removed button may hide an overlap. **Export report** includes the comparison when available. Review control names from both layouts before sharing.

## Report a layout problem without sharing your game

Select a finding and choose **Save example without names**. HudSweep writes a local JSON capture containing the viewport, optional safe-area insets and only the selected controls. The export replaces names with Control1 and Control2, where applicable. It omits custom metadata, the baseline and unrelated controls.

Open the example in HudSweep to check it reproduces the finding. The geometry is still visible. Review it before sharing and include any custom thresholds in your [issue](https://github.com/17BlackMVP/HudSweep/issues/new?template=layout.md). The normal **Export report** button still saves the full capture, including names.

## Join the project

- [Test the two-button fixture on a phone preset](https://github.com/17BlackMVP/HudSweep/issues/1) with a blank Studio place. No coding required.
- [Add a Reset thresholds button](https://github.com/17BlackMVP/HudSweep/issues/4) as a first JavaScript contribution. You can test it with the built-in demo.
- [Keep same-named buttons identifiable across captures](https://github.com/17BlackMVP/HudSweep/issues/5) if you work with Luau in Roblox Studio. The issue includes a two-button example.
- [Read the contribution guide](CONTRIBUTING.md) for test instructions and privacy precautions.

### Help test the Studio adapter

Try the [two-button Studio fixture](#reproduce-an-overlap-in-studio) on a phone preset. Press **F7**, then **K**, then **F7** once the buttons move. Check whether the 8 × 36 px overlap disappears. [Report a mismatch](https://github.com/17BlackMVP/HudSweep/issues/new?template=layout.md) with a minimal example and your device preset. Keep private game files and identifiers out of public reports.

### Make a portable copy

For a single portable file, run `node build.js` from the repository root and open **HudSweep.html** in your browser. It contains the inspector, both example layouts and the MIT licence. Share this file without including any of your own captures.


## Capture a Roblox layout

1. In a local test copy of your place, create a LocalScript under StarterPlayer → StarterPlayerScripts. Paste the contents of studio/Capture.client.luau. Remove it before publishing. The script also checks for Studio at runtime.
2. Start Play with the desired device emulator setting. Show the menu or HUD, wait for transitions to finish, focus the viewport and press F7. Use the client Output window. Copy the single line containing the capture. If the output is truncated, narrow your selection.
3. Expand **Paste a capture, report or Studio Output line**, paste and press **Inspect layout**. Select a finding to isolate the controls. Export creates a local report containing the last inspected scene and settings. The command-line tools accept the original capture JSON or an exported browser report.
4. Repeat on your smallest landscape phone, a portrait phone if supported, a tablet and desktop. Capture each state separately. After changing a layout, recapture at the same viewport and compare results.

You can paste the whole client line, including a timestamp such as `19:34:10.725` and a suffix such as `- Client - Capture:42`. HudSweep removes those labels after a successful inspection. For other formats, copy just the JSON object. Paste one capture at a time and keep logs private. The inspector retains control names in standard reports.

The Studio adapter is experimental and awaits Studio validation. It includes visible GuiButtons inside enabled ScreenGuis. Add a boolean HudSweep attribute set to true on other objects such as a health bar to include them. Set it to false on individual decorative or intentionally layered controls to omit them. Duplicate names receive a numeric suffix. Names can contain private data. Review before sharing. The adapter prints geometry and control names locally, without sending anything over the network.

## Format and rules

See demo.json. Supply width, height and items with unique string id and pixel x, y, w, h. Coordinates use the top left of the viewport. Set touch to true for tap targets. Optional inset is [left, top, right, bottom] in pixels, default all zero. Set it manually to match your test device and verify coordinate alignment with a screenshot, particularly for ScreenGui inset settings. Do not apply the same inset twice.

- Boundary flags any edge outside the safe rectangle.
- Target checks both dimensions against a configurable 44 pixel default. This is a project heuristic, not a physical size or platform guarantee.
- Overlap flags pairs whose intersection exceeds the tolerance on both axes. Touching edges pass.

Up to 200 controls per scene. Axis-aligned rectangles only. Clipping, rotations, stacking, opacity, actual input interception, CoreGui and layout changes between snapshots require manual review. A clean capture cannot guarantee playability.

## Automation

Use Node.js 22+ from the project root. No npm install required.

    node --test
    node cli.js tests/pass.json
    node cli.js demo.json tests/pass.json

Both commands accept a mix of raw captures and browser reports. For example, export the problem demo, save it in the project folder as `hudsweep-report.json` and run `node compare.js hudsweep-report.json fixed.json`. Expect three resolved findings. The CLI checks the geometry again using the defaults (44 px minimum, 0 px tolerance). The browser uses your current settings when you paste or open a report. Neither imports saved findings or a previous comparison.

Save captures as UTF-8. A leading byte order mark (BOM) is accepted. If you see `Invalid JSON in input 2`, check the second file for a truncated capture or a trailing comma. Syntax errors omit the input text. A message like `Cannot read input 2 (ENOENT)` means the second path could not be found. File read errors omit the path so private folder names stay out of error logs. Successful reports can include file paths and control names, so review them before sharing logs.

The CLI prints JSON with default thresholds. Exit 0 means clean, 1 means findings or empty capture, 2 means input error. The last example deliberately exits 1. In your project, run the CLI against newly captured fixtures before merging HUD changes. Static fixtures alone cannot detect changes in Studio. The included workflow tests the checker on pushes and pull requests.

Optional browser checks require Python, Playwright and Chromium. Run python tests/browser.py from the project root.

## Contributing

See CONTRIBUTING.md. MIT licensed. Independent community tool.

## Compare before and after

    node compare.js demo.json fixed.json

The example resolves three findings without removing a control. Reverse the filenames to see a failing regression check. Use two captures with the same viewport, safe area, UI state and stable, unique control names. Avoid relying on automatic numeric suffixes across runs.

The JSON report groups findings by rule and control IDs. Exit 1 requests review for new findings, changed measurements (including improvements) or missing controls. A removed control can make a finding disappear, so always check missingControls. Exit 0 means no such changes, even if old findings remain. Use cli.js for a strict clean-screen requirement. Exit 2 indicates invalid input or a viewport mismatch. This checks geometry only and cannot infer whether layout changes were intentional.

## Verify a Studio integration

Try a blank place with a ScreenGui using IgnoreGuiInset and a TextButton named TestTap. Set AnchorPoint to (0,0), Position to offsets (100,100) and Size to offsets (36,36). Capture at a viewport larger than 320 × 240. Confirm the measured position against the Studio properties and check for a target warning. Increase the size to 48 × 48 and repeat. Report any unexpected offset with the device preset, ScreenInsets property and both anonymised captures. Use a separate test place and exclude unrelated controls.

### Reproduce an overlap in Studio

In a blank Studio place add both scripts from the studio folder as separate LocalScripts in StarterPlayerScripts. Use a viewport at least 320 × 240. In Play mode press F7, then K, then F7 again after the buttons move. Save each JSON object in a separate file.

| State | Tap | Jump | Expected warnings for this pair |
| --- | --- | --- | --- |
| Initial | 36 × 36 at x=60 | 48 × 48 at x=88 | Small Tap and an 8 × 36 overlap |
| After K | 48 × 48 at x=60 | 48 × 48 at x=120 | None |

These are predicted results from the geometry. The Studio fixture still needs verification in the emulator. [Share your measurements on the fixture issue](https://github.com/17BlackMVP/HudSweep/issues/1), including the Studio version, device preset, viewport and inset settings. If you see different results, include only the two anonymised controls. Remove both scripts after the test.
