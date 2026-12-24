# Contributing to HudSweep

## First pull request

1. Choose an [open beginner task](https://github.com/17BlackMVP/HudSweep/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22). Check for an existing pull request or someone already working on it. Comment on the issue to coordinate.
2. Fork the project, clone your fork and create a branch. Open `index.html` locally. The problem demo should show three findings and the fixed demo should show none.
3. For inspector changes, start in `index.html` and `ui.js`. Test the behaviour in `tests/ui.test.js`. For geometry changes, start with a failing example in `tests/check.test.js`.
4. From the project root run `node --test` with Node.js 22 or later. No npm install is needed. Check both demos again. If you build a portable copy with `node build.js`, leave the generated HTML out of your commit.
5. Open a pull request linking the issue. Describe the behaviour before and after your change and list the checks you ran. The [Escape shortcut pull request](https://github.com/17BlackMVP/HudSweep/pull/3) is a small working example.

## Optional browser tests

GitHub Actions checks the browser at 375 and 1280 pixels wide. To reproduce these checks locally with Python 3.12 in a virtual environment, run

```sh
python -m pip install playwright==1.58.0
python -m playwright install chromium
python tests/browser.py
```

## Report a layout problem

Start with a reproducible layout problem. Include a minimal synthetic JSON capture, expected findings, actual findings and viewport size. Strip project names, user data, assets and private code. For Studio behaviour, include the emulator preset, ScreenGui inset settings and whether the screen scrolls.

Good first contributions include testing the F7 capture in Studio against a screenshot, adding a fixture for a tricky safe area, or documenting a known false positive. Keep runtime dependencies at zero and keep all analysis offline.

For release review, record tested Studio versions, any measurable coordinate offsets, and outstanding limitations. Only claim compatibility for configurations actually tested.
