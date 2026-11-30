# Configuration

## Commands

| Command | Default | Values |
|:---|:---|:---|
| `hover-focus.toggle` | enabled | toggles the mod on or off |
| `shared("hover-focus.enabled")` | `true` | `true` / `false`, persists across restarts |
| `herdr-app do hover-focus.toggle` | — | the same toggle from the CLI |

## Layout header block

The pane header is part of the mod. Add it to the pane frame in a layout file:

```json
"header": {
  "content": { "mod": "hover-focus" },
  "height": 30,
  "position": "top",
  "reveal": "always"
}
```

| Prop | Default | Values |
|:---|:---|:---|
| `height` | `30` | pixels; 24–36 keeps the header readable |
| `position` | `top` | `top` / `bottom` |
| `reveal` | `always` | `always` shows every header; `hover` shows it only under the pointer |

## Timing

| Setting | Default | Values |
|:---|:---|:---|
| hover debounce | `35` ms | fixed in `focus.js`; short enough to feel instant, long enough to ignore a sweep across a split |

## State written

The mod writes one shared key, `hover-focus.enabled`. It never edits a layout or
`config` file on its own; a toggle only changes runtime shared state.
