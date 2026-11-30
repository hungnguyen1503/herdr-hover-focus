# Hover Focus — Design

## Why window-level mouse handling

A pane header can only see the pointer while it is over that header. Focus-follows-pointer
has to work when the pointer is anywhere over a pane, so the mod reads mouse position at
window scope and decides which region owns it.

`decideTarget` in `focus.js` maps a window point to a region: a pane, the right-hand
panel, or the sidebar. `computePaneRects` takes the rectangles the app reports for panes
and panels and answers which rect contains the point, topmost first. Without both, hovering
the panel or the sidebar would leave focus on whatever pane was last focused.

## Debounce

Moving the pointer across a split crosses a boundary in a single event burst. A 35 ms
debounce collapses that burst into one focus change, so dragging across two panes does not
fire two `pane.focus` calls and flicker the accent border.

## Coverage

- **Panes** — the primary case: hover a split, keyboard focus follows.
- **Right-hand panel and sidebar** — covered by the same window-level handler; a pane-only
  handler would steal nothing and leave focus stale.
- **Non-pane areas** (status bar, tab strip) — ignored, so crossing the chrome never
  changes focus.

## Mouse drags

A press (`pressed_button`) suppresses the focus change, so selecting text or resizing with
the mouse does not move focus mid-gesture. The handler resumes on release.

## Boundaries

The mod reads window geometry and calls `pane.focus`. It never splits, closes, spawns or
reorders a pane on its own — the header buttons do that only when clicked.
