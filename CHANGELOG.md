# Changelog

## 1.0.1

- Fix erratic pane focus snapping and header hover toggling after entering the sidebar (`spaces`/`agents`/`scope`) or opening the right panel (`files`/`changes`).
- Replace shallow `layoutObj.children[1].children` lookup with recursive node traversal (`findNode`) so nested `work > work-body > panel` is accurately detected and excluded.
- Remove sticky module-level `activeHoverPane` state, relative `pane.go` navigation, and the arbitrary `candidate = this` fallback on unmatched pointer positions.
- Compute mutually disjoint pane rectangles from active tab header bounds, viewport size, and layout padding/gaps, handling top/bottom headers, vertical/horizontal splits, and zoomed panes deterministically.
- Remove unintended `"focusable": true` from `mod.json` so `pane.go` targets terminal panes rather than header views.
- Extract pure `decideTarget` / `computePaneRects` helpers into `mods/hover-focus/focus.js` with Node unit tests in `tests/focus.test.mjs`.

## 1.0.0

- Initial release.
