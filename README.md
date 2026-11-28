# hover-focus

Focus-follows-pointer for [herdr-app](https://github.com/herdr-app): move your mouse over a pane and keyboard focus follows it, with a live header showing each pane's program, working directory, status, and one-click split/zoom/close actions.

## What it does

- **Focus follows the pointer.** Sliding the real mouse cursor from the left pane into the right pane of a split moves keyboard focus left→right (and right→left), with no keystroke and no explicit `pane.focus` command — the mod issues it for you. The accent focus border moves with it.
- **Hover header actions.** Hovering a pane's header reveals its action buttons: split-right, split-down, zoom/unzoom, and close.
- **Informative header.** Each header shows the program icon, the program name, the working directory (with `~` used in place of your home path), and a status chip — a spinner while the pane is `working`, a `Needs you` badge when it is `blocked`, and a dot once it is `done`.
- **Remembered on/off state.** Whether the behavior is enabled is stored under `shared("hover-focus.enabled")`, so your choice survives restarts.
- **Polite guards.** It never steals focus while a mouse button is held (`pressed_button`), debounces pointer movement by ~35 ms (`cx.sleep(35)` with a `pendingToken` cancellation so only the latest hover wins), and re-checks `focused()` after the debounce before acting.

## Install

1. Copy the `mods/hover-focus` folder into your herdr-app mods directory:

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

## Limitations

- The sidebar and the right panel cannot take keyboard focus the way a pane can. Hovering them routes through `run("pane.go", {direction:"left"|"right"})`, so reaching them is *directional* movement, not a true element focus.
- Sidebar detection keys off the layout node id `sidebar` with a default width of `268` px; panel detection keys off the `panel` node with a default of `368` px. A heavily customised layout can widen either region, in which case the pointer may need to be inside the actual region for the hop to fire.
- Windows-first. Nothing in the code is Windows-specific, but only Windows has been tested.
- The numeric thresholds — the `35` ms debounce and the `268`/`368` default widths — are tunable constants near the top of `main.js`; adjust them to match your layout.

## Tested with

- herdr-app `0.1.18`
- Windows 11
- Layout `Customized`

## License

MIT — see [LICENSE](LICENSE).
