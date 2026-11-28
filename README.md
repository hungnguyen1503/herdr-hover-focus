# hover-focus

Focus-follows-pointer for [herdr-app](https://github.com/herdrdev/herdr-app): hover over any pane and keyboard focus follows your mouse.

![hover-focus](screenshot.png)

## What you see

- **Focus follows pointer**: moving your mouse across a split moves keyboard focus and the accent border to that pane (after a 35 ms debounce).
- **Live pane headers**: each header displays the active program icon, process name, working directory (`~` for home), and a status indicator (spinner when `working`, `Needs you` badge when `blocked`, or dot when `done`).
- **Header actions**: hovering any pane header reveals one-click buttons to split right (`pane.split`), split down, zoom (`pane.zoom`), and close (`pane.close`).

## Install

1. Copy the `mods/hover-focus/` folder into `~/.config/herdr-app/mods/` (or `%USERPROFILE%\.config\herdr-app\mods\`).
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
   ```
   herdr-app check mods/hover-focus
   ```

## Toggle

Turn focus-follows-pointer on or off without editing your layout:

- **Command palette**: **Toggle Hover Focus** (`hover-focus.toggle`)
- **CLI**: `herdr-app do hover-focus.toggle`

The setting is saved to `shared("hover-focus.enabled")` and persists across restarts.

## Good to know

- Tested with herdr-app `0.1.18` on Windows 11.
- Focus follows the pointer across splits; mouse drags (`pressed_button`) and non-pane areas (sidebar, panel, tabs, status) will not steal focus.
- Toggling the mod updates runtime shared state (`shared`), leaving your layout and configuration files untouched.

## Related

- [`monorkin/herdr-app-hoverfocus`](https://github.com/monorkin/herdr-app-hoverfocus) (MIT) — focuses the pane under the pointer with a ~330-byte pane-header overlay (`place: "none"`, `.on_hover` → `run("pane.focus", { pane: props().pane })`, guarded by `window().active()`). Simpler than ours because it never reads window-level coordinates; it only works where a pane header can be overridden.
- [`mikeholp87/herdr-mods`](https://github.com/mikeholp87/herdr-mods) — ships a community "Auto Focus" hover mod for the legacy `herdr` TUI (different runtime from the desktop app).

This mod covers panes, the right-hand panel, and the sidebar; that sidebar coverage is why it needs window-level mouse handling (`decideTarget` and `computePaneRects` in `focus.js`).

## License

MIT — see [LICENSE](LICENSE).
