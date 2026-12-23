# Contributing to HudSweep

Start with a reproducible layout problem. Include a minimal synthetic JSON capture, expected findings, actual findings and viewport size. Strip project names, user data, assets and private code. For Studio behaviour, include the emulator preset, ScreenGui inset settings and whether the screen scrolls.

Good first contributions include testing the F7 capture in Studio against a screenshot, adding a fixture for a tricky safe area, or documenting a known false positive. For geometry changes add a failing case to tests/check.test.js first. Run node --test and check both demos before opening a pull request. Keep runtime dependencies at zero and keep all analysis offline.

For release review, record tested Studio versions, any measurable coordinate offsets, and outstanding limitations. Only claim compatibility for configurations actually tested.
