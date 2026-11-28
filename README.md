# hover-focus

Focus-follows-pointer for [herdr-app](https://github.com/herdr-app): move your mouse over a pane and keyboard focus follows it, with a live header showing each pane's program, working directory, status, and one-click split/zoom/close actions.

## What it does

- **Focus follows the pointer.** Sliding the real mouse cursor from the left pane into the right pane of a split moves keyboard focus left→right (and right→left), with no keystroke and no explicit `pane.focus` command — the mod issues it for you. The accent focus border moves with it.
- **Hover header actions.** Hovering a pane's header reveals its action buttons: split-right, split-down, zoom/unzoom, and close.
- **Informative header.** Each header shows the program icon, the program name, the working directory (with `~` used in place of your home path), and a status chip — a spinner while the pane is `working`, a `Needs you` badge when it is `blocked`, and a dot once it is `done`.
- **Remembered on/off state.** Whether the behavior is enabled is stored under `shared("hover-focus.enabled")`, so your choice survives restarts.
- **Polite guards.** It never steals focus while a mouse button is held (`pressed_button`), debounces pointer movement by ~35 ms (`cx.sleep(35)` with a `pendingToken` cancellation so only the latest hover wins), and re-checks `focused()` after the debounce before acting.

## Install

1. Copy the `mods/hover-focus` folder (`main.js`, `focus.js`, `mod.json`, and `icons/`) into your herdr-app mods directory:

   ```
   %USERPROFILE%\.config\herdr-app\mods\
   ```

2. Wire the mod into the pane frame of your active layout as its header. Add (or replace) the frame's `header` block so it reads:

   ```json
   "header": {
     "content": { "mod": "hover-focus" },
     "height": 30,
     "position": "top",
     "reveal": "always"
   }
   ```

3. Reload the layout so the change takes effect:

   ```
   herdr-app do layout.switch --name <layout>
   ```

## Toggle

Focus-follows-pointer can be turned on and off without editing the layout:

- From the command palette: **Toggle Hover Focus** (`hover-focus.toggle`).
- From the shell: `herdr-app do hover-focus.toggle`.

The resulting state is persisted to `shared("hover-focus.enabled")`, so it is restored next time herdr-app starts.

## Behavior & Limitations

- Moving the pointer over the sidebar (`spaces`, `agents`, `scope`), the right panel (`files`, `changes`), the tab bar, the status bar, or gaps between panes is a **no-op** — `hover-focus` never emits `pane.go` and never steals focus when leaving pane geometry.
- Pane targeting derives disjoint regions from each active pane header's bounds, viewport dimensions, and the live `layout()` tree (`sidebar`, `work-body`, `panel`, `tabs`, `status`), adapting automatically to resized sidebars, open/closed right panels, horizontal/vertical splits, and zoomed panes.
- Windows-first. Nothing in the code is Windows-specific, but only Windows has been tested.
- The `35` ms settle debounce (`HOVER_DEBOUNCE_MS`) is defined at the top of `mods/hover-focus/focus.js`.

## Tested with

- herdr-app `0.1.18` (live `check` and `status` verified; decision geometry verified via `node --test tests/focus.test.mjs`; live OS pointer sweep not automated inside sandbox)
- Windows 11
- Layout `Customized`

## License

MIT — see [LICENSE](LICENSE).
