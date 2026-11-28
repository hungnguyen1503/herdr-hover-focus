import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import {
  panes,
  props,
  run,
  theme,
  home,
  layout,
  focused,
  shared,
  setShared,
  nextCommand,
  checking,
  notify,
} from "herdr";

const instances = new Map();
let pendingToken = 0;
let activeHoverPane = null;

function trimTrailingSlash(path) {
  return String(path ?? "").replace(/[\\/]+$/, "");
}

function formatCwd(cwd) {
  if (!cwd) return "";
  const norm = trimTrailingSlash(cwd);
  const userHome = trimTrailingSlash(home());
  if (!userHome) return cwd;
  const lowerCwd = norm.toLowerCase();
  const lowerHome = userHome.toLowerCase();
  if (lowerCwd === lowerHome) return "~";
  if (lowerCwd.startsWith(lowerHome + "/") || lowerCwd.startsWith(lowerHome + "\\")) {
    return "~" + norm.slice(userHome.length);
  }
  return cwd;
}

function renderProgramIcon(program, size, color) {
  if (!program?.icon) return null;
  return program.tint
    ? svg(program.icon).size(size).flex_none().text_color(color)
    : image(program.icon).w(size).h(size).flex_none();
}

export default class HoverFocusView extends View {
  init(_props, cx) {
    this.hovered = false;
    this.bounds = null;
    this.paneId = props()?.pane ?? null;
    this.terminalId = props()?.terminal ?? null;

    if (!checking()) {
      cx.spawn(async (cx) => {
        for (;;) {
          const cmd = await nextCommand();
          if (cmd === "toggle") {
            const current = shared("hover-focus.enabled");
            const next = current === false ? true : false;
            setShared("hover-focus.enabled", next);
            notify({
              title: "Hover Focus",
              body: next ? "Focus-follows-pointer enabled" : "Focus-follows-pointer disabled",
            });
          }
          cx.notify();
        }
      });
    }
  }

  close(_cx) {
    if (this.paneId) {
      instances.delete(this.paneId);
    }
  }

  me() {
    const list = panes();
    return list.find((p) => p.pane === this.paneId) ?? list.find((p) => p.terminal === this.terminalId);
  }

  handleWindowMouseMove(e, cx) {
    if (e.bounds) {
      this.bounds = e.bounds;
    }

    if (shared("hover-focus.enabled") === false) return;
    if (e.pressed_button) return;

    const cur = focused();
    if (!cur || (!cur.pane && !cur.terminal)) return;

    const posX = e.position.x;
    const posY = e.position.y;

    const layoutObj = layout();
    const sidebarNode = layoutObj?.children?.find((c) => c.id === "sidebar");
    const sidebarWidth = typeof sidebarNode?.size?.px === "number" ? sidebarNode.size.px : 268;

    if (posX >= 0 && posX < sidebarWidth) {
      if (activeHoverPane !== "sidebar") {
        activeHoverPane = "sidebar";
        run("pane.go", { direction: "left" });
        cx.notify();
      }
      return;
    }

    const panelNode = layoutObj?.children?.[1]?.children?.find((c) => c.id === "panel");
    const isPanelVisible = panelNode && !panelNode.hidden;
    const panelWidth = typeof panelNode?.size?.px === "number" ? panelNode.size.px : 368;

    if (isPanelVisible) {
      let maxHeaderRight = 0;
      for (const inst of instances.values()) {
        if (inst.bounds) {
          maxHeaderRight = Math.max(maxHeaderRight, inst.bounds.x + inst.bounds.width);
        }
      }
      if (maxHeaderRight > 0 && posX >= maxHeaderRight) {
        if (activeHoverPane !== "panel") {
          activeHoverPane = "panel";
          run("pane.go", { direction: "right" });
          cx.notify();
        }
        return;
      }
    }

    let candidate = null;
    for (const inst of instances.values()) {
      const b = inst.bounds;
      if (!b) continue;
      if (posX >= b.x && posX <= b.x + b.width) {
        if (!candidate || b.y <= posY && b.y > candidate.bounds.y) {
          candidate = inst;
        } else if (!candidate && b.y <= posY) {
          candidate = inst;
        }
      }
    }

    if (!candidate) {
      candidate = this;
    }

    const targetPane = candidate.paneId;
    const targetTerminal = candidate.terminalId;

    if (activeHoverPane !== targetPane) {
      activeHoverPane = targetPane;
      cx.notify();
    }

    if (cur.pane === targetPane || (targetTerminal && cur.terminal === targetTerminal)) {
      return;
    }

    const token = ++pendingToken;
    cx.spawn(async (cx) => {
      await cx.sleep(35);
      if (token !== pendingToken) return;

      const activeNow = focused();
      if (!activeNow || (!activeNow.pane && !activeNow.terminal)) return;
      if (activeNow.pane === targetPane || (targetTerminal && activeNow.terminal === targetTerminal)) {
        return;
      }

      if (targetTerminal) {
        run("pane.focus", { terminal: targetTerminal });
      } else if (targetPane) {
        run("pane.focus", { pane: targetPane });
      }
    });
  }

  actionButton(t, id, glyph, iconSize, command, args) {
    return div()
      .id(id)
      .p(3)
      .rounded(4)
      .text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => {
        cx.stop_propagation();
        run(command, args);
      })
      .child(svg(`mods/hover-focus/icons/${glyph}.svg`).size(iconSize));
  }

  render() {
    this.paneId = props()?.pane ?? this.paneId;
    this.terminalId = props()?.terminal ?? this.terminalId;

    if (this.paneId) {
      instances.set(this.paneId, this);
    }

    const t = theme();
    const p = this.me();
    if (!p) return div();

    const pane = p.pane ?? this.paneId;
    const isFocused = Boolean(p.focused);
    const isHovered = Boolean(this.hovered || activeHoverPane === pane);

    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const iconSize = 14;
    const pic = renderProgramIcon(p.program, iconSize, t.dim);
    const st = p.status;

    return h_flex()
      .id(`hover-focus-head-${pane}`)
      .size_full()
      .px(10)
      .gap(8)
      .items_center()
      .bg(isFocused ? t.background : (isHovered ? t.hover : t.canvas))
      .border_b(1)
      .border_color(isFocused || isHovered ? t.accent : t.border)
      .text_size(13)
      .on_hover((hovered, cx) => {
        this.hovered = hovered;
        if (hovered) {
          activeHoverPane = pane;
        } else if (activeHoverPane === pane) {
          activeHoverPane = null;
        }
        cx.notify();
      })
      .on_window_mouse_move((e, cx) => this.handleWindowMouseMove(e, cx))
      .on_click(() => run("pane.focus", { pane }))
      .when(isFocused || isHovered, (el) =>
        el.child(
          div()
            .flex_none()
            .w(3)
            .h(16)
            .rounded(2)
            .bg(t.accent)
        )
      )
      .when(Boolean(pic), (el) => el.child(pic))
      .child(
        div()
          .flex_none()
          .truncate()
          .max_w(260)
          .font_medium()
          .text_color(isFocused ? t.foreground : t.dim)
          .child(name)
      )
      .child(
        div()
          .flex_1()
          .truncate()
          .text_color(t.dim)
          .child(formatCwd(p.cwd))
      )
      .when(st === "working", (el) =>
        el.child(
          svg("mods/hover-focus/icons/spinner.svg")
            .size(10)
            .mx(3)
            .flex_none()
            .text_color(t.working)
            .spin(900)
        )
      )
      .when(st === "blocked", (el) =>
        el.child(
          div()
            .flex_none()
            .px(6)
            .h(18)
            .flex()
            .items_center()
            .rounded(5)
            .bg((t.blocked ?? "#ef4444") + "26")
            .text_size(10.5)
            .font_semibold()
            .text_color(t.blocked ?? "#ef4444")
            .child("Needs you")
        )
      )
      .when(st === "done", (el) =>
        el.child(
          div()
            .size(10)
            .rounded(5)
            .flex_none()
            .bg(t.done ?? "#22c55e")
        )
      )
      .when(isHovered, (el) =>
        el
          .child(this.actionButton(t, `hf-r-${pane}`, "split-right", iconSize, "pane.split", { direction: "right", pane }))
          .child(this.actionButton(t, `hf-d-${pane}`, "split-down", iconSize, "pane.split", { direction: "down", pane }))
          .child(this.actionButton(t, `hf-z-${pane}`, p.zoomed ? "unzoom" : "zoom", iconSize, "pane.zoom", { pane }))
          .child(this.actionButton(t, `hf-x-${pane}`, "close", iconSize, "pane.close", { pane }))
      );
  }
}
