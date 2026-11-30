# Hover Focus

<p align="center">
  <a href="https://github.com/hungnguyen1503/herdr-hover-focus/actions/workflows/ci.yml"><img alt="tests" src="https://github.com/hungnguyen1503/herdr-hover-focus/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <img alt="Node 22" src="https://img.shields.io/badge/Node-22-3C873A?logo=node.js&logoColor=white">
  <img alt="Herdr 0.1.18+" src="https://img.shields.io/badge/Herdr-0.1.18%2B-89b4fa">
  <a href="LICENSE"><img alt="license MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#install">Install</a> •
  <a href="#configuration">Configuration</a> •
  <a href="#troubleshooting">Troubleshooting</a> •
  <a href="#development">Development</a> •
  <a href="#related">Related</a> •
  <a href="#license">License</a>
</p>

Focus-follows-pointer for [herdr-app](https://github.com/herdrdev/herdr-app): a pane header that moves keyboard focus and the accent border to whichever pane your mouse is over, after a 35 ms debounce. Each header shows the active program icon, process name, working directory and a live status indicator, and reveals one-click split, zoom and close buttons on hover. It only reads the pointer to pick which pane holds keyboard focus — it never types into a pane, clicks, launches an agent, or edits your layout or config files.

## Features

![hover-focus: the pointer crosses a split and the keyboard focus border follows](docs/demo/hover-focus.gif)

<p align="center"><img alt="hover-focus moving keyboard focus and the accent border to the pane under the cursor" src="screenshot.png"></p>

- **Focus follows pointer**: moving the mouse across a split moves keyboard focus and the accent border to that pane after a 35 ms debounce; mouse drags (`pressed_button`) and non-pane areas (sidebar, panel, tabs, status) never steal focus.
- **Live pane headers**: each header displays the active program icon, process name, working directory (`~` for home) and a status indicator — spinner when `working`, `Needs you` badge when `blocked`, or dot when `done`.
- **Header actions**: hovering any pane header reveals one-click buttons to split right (`pane.split`), split down, zoom (`pane.zoom`) and close (`pane.close`).

## Install

1. Copy the `mods/hover-focus/` folder into `~/.config/herdr-app/mods/` (Windows: `%USERPROFILE%\.config\herdr-app\mods\`).
2. Add the header to the pane frame in your layout:
   ```json
   "header": {
     "content": { "mod": "hover-focus" },
     "height": 30,
     "position": "top",
     "reveal": "always"
   }
   ```
3. Check the mod:
   ```bash
   herdr-app check mods/hover-focus
   ```

> [!IMPORTANT]
> This mod declares `place: "none"`, so it renders only where a layout block names it. Without the header block in step 2, the mod loads but changes nothing on screen.

## Configuration

| Option | Default | Values |
|:---|:---|:---|
| `hover-focus.enabled` | `true` | `true` / `false`, flipped at runtime |

Turn focus-follows-pointer on or off without editing your layout:

- **Command palette**: **Toggle Hover Focus** (`hover-focus.toggle`)
- **CLI**: `herdr-app do hover-focus.toggle`

The setting is saved to `shared("hover-focus.enabled")` and persists across restarts; toggling leaves your layout and config files untouched.

## Troubleshooting

```bash
herdr-app check mods/hover-focus   # manifest parses and init runs clean
npm test                           # focus-decision unit tests
```

- **Nothing happens on hover.** The layout block is missing or malformed — with `place: "none"` the mod renders only where a block names it. Re-add the header block and rerun `herdr-app check`.
- **Focus won't leave a pane.** You are inside an overlay, a zoomed pane, or mid-drag (`pressed_button`); hover is intentionally suppressed in those states. Release the drag or unzoom first.
- **Headers render blank.** The `icons/` folder did not copy with the payload; copy the whole `mods/hover-focus/` directory, not just `main.js`.

## Development

```bash
npm test          # node --test tests/*.test.mjs
npm run check     # herdr-app check mods/hover-focus (requires the app on PATH)
```

The focus logic lives in `mods/hover-focus/focus.js` as pure, host-free helpers (`decideTarget`, `computePaneRects`, `isWindowWideBounds`) so it can be unit-tested under Node without the app; the view in `mods/hover-focus/main.js` wires those helpers to the gpui-kit header. `gpui-kit.d.ts` and `jsconfig.json` are generated typing and never edited by hand.

## Related

- [`monorkin/herdr-app-hoverfocus`](https://github.com/monorkin/herdr-app-hoverfocus) (MIT) — focuses the pane under the pointer with a ~330-byte pane-header overlay (`place: "none"`, `.on_hover` → `run("pane.focus", { pane: props().pane })`, guarded by `window().active()`). Simpler than ours because it never reads window-level coordinates; it only works where a pane header can be overridden.
- [`mikeholp87/herdr-mods`](https://github.com/mikeholp87/herdr-mods) — ships a community "Auto Focus" hover mod for the legacy `herdr` TUI (different runtime from the desktop app).

This mod covers panes, the right-hand panel and the sidebar; that sidebar coverage is why it needs window-level mouse handling (`decideTarget` and `computePaneRects` in `mods/hover-focus/focus.js`).

## License

MIT, see [LICENSE](LICENSE).
