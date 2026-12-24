---
'@ui-theme/cli': patch
---

`uitheme migrate packages` now changes the package name in `jest.mock`,
`jest.requireActual`, and `vi.mock` calls. It skips the generated `ios`,
`android`, and `.expo` folders. It warns you when it changes `uitheme-rn` imports
but `package.json` does not declare `uitheme-rn`.
