/**
 * Pure geometry and focus-target selection for hover-focus.
 * Kept free of host runtime imports so it can be tested directly in Node.
 */

export const HOVER_DEBOUNCE_MS = 35;

/**
 * Recursively locates a layout node by id.
 * @param {any} node
 * @param {string} id
 * @returns {any}
 */
export function findNode(node, id) {
  if (!node) return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

/**
 * Finds the active pane frame configuration in a layout tree.
 * @param {any} node
 * @returns {any}
 */
export function findPaneFrame(node) {
  if (!node || node.hidden) return null;
  if (node.content?.tab && node.content.pane) return node.content.pane;
  let children = node.children ?? [];
  if (node.type === "stack") {
    const visible = children.filter((child) => !child.hidden);
    children = [visible.find((child) => child.id === node.active) ?? visible[0]];
  }
  for (const child of children) {
    const frame = findPaneFrame(child);
    if (frame) return frame;
  }
  return null;
}

/**
 * Returns true when bounds span the entire viewport rather than a single header element.
 * @param {any} bounds
 * @param {any} viewport
 * @returns {boolean}
 */
export function isWindowWideBounds(bounds, viewport) {
  if (!bounds || typeof bounds.width !== "number" || typeof bounds.height !== "number") return false;
  if (!viewport || typeof viewport.width !== "number" || typeof viewport.height !== "number") return false;
  return bounds.x <= 0 && bounds.y <= 0 && bounds.width >= viewport.width && bounds.height >= viewport.height;
}

function layoutMetrics(layoutObj, viewport) {
  const sidebarNode = findNode(layoutObj, "sidebar");
  const workBodyNode = findNode(layoutObj, "work-body");
  const panelNode = findNode(layoutObj, "panel");
  const tabsNode = findNode(layoutObj, "tabs");
  const statusNode = findNode(layoutObj, "status");
  const paneFrameCfg = findPaneFrame(layoutObj);

  const rootChildren = Array.isArray(layoutObj?.children) ? layoutObj.children : [];
  const sidebarIdx = rootChildren.findIndex((c) => c.id === "sidebar");
  const workIdx = rootChildren.findIndex((c) => c.id === "work");
  const sidebarOnRight = sidebarIdx !== -1 && workIdx !== -1 && sidebarIdx > workIdx;
  const sidebarVisible = Boolean(sidebarNode && !sidebarNode.hidden);
  const sidebarWidth = sidebarVisible
    ? (typeof sidebarNode.size?.px === "number" ? sidebarNode.size.px : 268)
    : 0;
  const rootDivider = typeof layoutObj?.divider?.width === "number" ? layoutObj.divider.width : 0;

  const workBodyPadding = typeof workBodyNode?.padding === "number" ? workBodyNode.padding : 0;
  const workBodyGap = typeof workBodyNode?.gap === "number" ? workBodyNode.gap : 0;

  const bodyChildren = Array.isArray(workBodyNode?.children) ? workBodyNode.children : [];
  const panelIdx = bodyChildren.findIndex((c) => c.id === "panel");
  const mainIdx = bodyChildren.findIndex((c) => c.id === "main");
  const panelOnLeft = panelIdx !== -1 && mainIdx !== -1 && panelIdx < mainIdx;
  const panelVisible = Boolean(panelNode && !panelNode.hidden);
  const panelWidth = panelVisible
    ? (typeof panelNode.size?.px === "number" ? panelNode.size.px : 368)
    : 0;

  const tabsHeight = tabsNode && !tabsNode.hidden && typeof tabsNode.size?.px === "number"
    ? tabsNode.size.px
    : 0;
  const statusHeight = statusNode && !statusNode.hidden && typeof statusNode.size?.px === "number"
    ? statusNode.size.px
    : 0;

  const minWorkY = tabsHeight > 0 ? tabsHeight + workBodyPadding : 0;
  const maxWorkY = viewport && typeof viewport.height === "number" && viewport.height > 0
    ? Math.max(minWorkY, viewport.height - statusHeight - workBodyPadding)
    : Infinity;

  const paneGap = typeof paneFrameCfg?.gap === "number" ? paneFrameCfg.gap : 8;
  const headerAtBottom = paneFrameCfg?.header?.position === "bottom";

  const sidebarReserve = sidebarVisible ? sidebarWidth + rootDivider : 0;
  const workLeft =
    (sidebarOnRight ? 0 : sidebarReserve) +
    workBodyPadding +
    (panelVisible && panelOnLeft ? panelWidth + workBodyGap : 0);
  const workRight =
    viewport && typeof viewport.width === "number" && viewport.width > 0
      ? (sidebarOnRight ? viewport.width - sidebarReserve : viewport.width) -
        workBodyPadding -
        (panelVisible && !panelOnLeft ? panelWidth + workBodyGap : 0)
      : Infinity;

  return {
    sidebarVisible,
    sidebarOnRight,
    sidebarWidth,
    rootDivider,
    panelVisible,
    panelOnLeft,
    panelWidth,
    workBodyPadding,
    workBodyGap,
    workLeft,
    workRight,
    minWorkY,
    maxWorkY,
    paneGap,
    headerAtBottom,
  };
}

function isExcludedByLayout(posX, posY, m, viewport) {
  if (m.sidebarVisible) {
    if (!m.sidebarOnRight && posX < m.sidebarWidth) return true;
    if (m.sidebarOnRight && viewport?.width > 0 && posX >= viewport.width - m.sidebarWidth) {
      return true;
    }
  }

  if (m.panelVisible && viewport?.width > 0) {
    const sidebarReserve = m.sidebarVisible ? m.sidebarWidth + m.rootDivider : 0;
    if (!m.panelOnLeft) {
      const workRight = m.sidebarOnRight ? viewport.width - sidebarReserve : viewport.width;
      const panelStart = workRight - m.workBodyPadding - m.panelWidth - m.workBodyGap;
      if (posX >= panelStart) return true;
    } else {
      const workLeft = m.sidebarOnRight ? 0 : sidebarReserve;
      const panelEnd = workLeft + m.workBodyPadding + m.panelWidth + m.workBodyGap;
      if (posX < panelEnd) return true;
    }
  }

  if (posY < m.minWorkY || posY >= m.maxWorkY) return true;

  return false;
}

/**
 * Derives disjoint pane hit-test rectangles from mounted header bounds and layout metrics.
 * @param {any} instances
 * @param {any} layoutObj
 * @param {any} curFocused
 * @param {any} options
 * @returns {{ paneId: string | null, terminalId: string | null, x1: number, x2: number, y1: number, y2: number }[]}
 */
export function computePaneRects(instances, layoutObj, curFocused, options = {}) {
  const rawList = instances instanceof Map
    ? Array.from(instances.values())
    : Array.isArray(instances)
      ? instances
      : Array.from(instances ?? []);

  let tabEntries = rawList.filter((inst) => inst && (inst.paneId || inst.terminalId));

  const activeTab =
    curFocused?.tab ??
    (Array.isArray(options.panes) ? options.panes.find((p) => p.focused)?.tab : null) ??
    null;

  if (Array.isArray(options.panes) && options.panes.length > 0 && activeTab) {
    const tabPanes = options.panes.filter((p) => p.tab === activeTab);
    if (tabPanes.length > 0) {
      const zoomed = tabPanes.find((p) => p.zoomed);
      if (zoomed) {
        tabEntries = tabEntries.filter((inst) => inst.paneId === zoomed.pane);
      } else {
        const tabPaneIds = new Set(tabPanes.map((p) => p.pane));
        tabEntries = tabEntries.filter((inst) => !inst.paneId || tabPaneIds.has(inst.paneId));
      }
    }
  }

  const m = layoutMetrics(layoutObj, options.viewport);

  const activeEntries = tabEntries.filter(
    (inst) =>
      inst.bounds &&
      typeof inst.bounds.x === "number" &&
      typeof inst.bounds.y === "number" &&
      typeof inst.bounds.width === "number" &&
      typeof inst.bounds.height === "number" &&
      inst.bounds.width > 0 &&
      inst.bounds.height > 0 &&
      !isWindowWideBounds(inst.bounds, options.viewport)
  );

  // Fallback when per-header bounds are absent or window-wide: single-pane or hovered-header target.
  if (activeEntries.length === 0) {
    const fallback = tabEntries.length === 1 ? tabEntries[0] : tabEntries.find((inst) => inst.hovered === true);
    if (!fallback) return [];
    return [
      {
        paneId: fallback.paneId ?? null,
        terminalId: fallback.terminalId ?? null,
        x1: m.workLeft,
        x2: m.workRight,
        y1: m.minWorkY,
        y2: m.maxWorkY,
      },
    ];
  }

  return activeEntries.map((inst) => {
    const b = inst.bounds;
    const x1 = b.x;
    const x2 = b.x + b.width;

    if (!m.headerAtBottom) {
      let nextY = Infinity;
      for (const other of activeEntries) {
        if (other === inst || (inst.paneId && other.paneId === inst.paneId)) continue;
        const ob = other.bounds;
        const overlapsX = Math.min(x2, ob.x + ob.width) > Math.max(x1, ob.x);
        if (overlapsX && ob.y > b.y && ob.y < nextY) {
          nextY = ob.y;
        }
      }
      const y1 = b.y;
      const y2 = nextY !== Infinity ? Math.max(b.y + b.height, nextY - m.paneGap) : m.maxWorkY;
      return {
        paneId: inst.paneId ?? null,
        terminalId: inst.terminalId ?? null,
        x1,
        x2,
        y1,
        y2,
      };
    }

    let prevBottom = -Infinity;
    for (const other of activeEntries) {
      if (other === inst || (inst.paneId && other.paneId === inst.paneId)) continue;
      const ob = other.bounds;
      const overlapsX = Math.min(x2, ob.x + ob.width) > Math.max(x1, ob.x);
      const otherBottom = ob.y + ob.height;
      if (overlapsX && otherBottom < b.y && otherBottom > prevBottom) {
        prevBottom = otherBottom;
      }
    }
    const y1 = prevBottom !== -Infinity ? Math.min(b.y, prevBottom + m.paneGap) : m.minWorkY;
    const y2 = b.y + b.height;
    return {
      paneId: inst.paneId ?? null,
      terminalId: inst.terminalId ?? null,
      x1,
      x2,
      y1,
      y2,
    };
  });
}

/**
 * Computes the focus command for a pointer move event, or null when no focus change should occur.
 * @param {any} event
 * @param {any} instances
 * @param {any} layoutObj
 * @param {any} curFocused
 * @param {any} options
 * @returns {{ branch: "pane", command: "pane.focus", args: { pane?: string, terminal?: string } } | null}
 */
export function decideTarget(event, instances, layoutObj, curFocused, options = {}) {
  if (options.enabled === false) return null;
  if (!event || !event.position) return null;
  if (event.pressed_button) return null;
  // No suppression on a pane-less focused() here: after a click in Spaces/Agents/Scope (or any panel)
  // the app reports pane:null, terminal:null, and hover must still work — that is exactly when the
  // pointer is asking for a terminal. Overlay safety comes from requiring a positive pane-column hit below.

  const posX = event.position.x;
  const posY = event.position.y;
  if (!Number.isFinite(posX) || !Number.isFinite(posY) || posX < 0 || posY < 0) return null;

  const viewport = options.viewport ?? null;
  if (viewport && typeof viewport.width === "number" && posX >= viewport.width) return null;
  if (viewport && typeof viewport.height === "number" && posY >= viewport.height) return null;

  const m = layoutMetrics(layoutObj, viewport);
  if (isExcludedByLayout(posX, posY, m, viewport)) return null;

  const rects = computePaneRects(instances, layoutObj, curFocused, options);
  const matches = rects.filter(
    (rect) => posX >= rect.x1 && posX < rect.x2 && posY >= rect.y1 && posY < rect.y2
  );
  if (matches.length === 0) return null;

  let match = matches[0];
  if (matches.length > 1) {
    let bestArea = Infinity;
    let tied = false;
    for (const rect of matches) {
      const area = (rect.x2 - rect.x1) * (rect.y2 - rect.y1);
      if (area < bestArea) {
        bestArea = area;
        match = rect;
        tied = false;
      } else if (area === bestArea) {
        tied = true;
      }
    }
    if (tied) return null;
  }

  if (match.paneId && curFocused?.pane === match.paneId) return null;
  if (!match.paneId && match.terminalId && curFocused?.terminal === match.terminalId) return null;

  const args = match.paneId ? { pane: match.paneId } : { terminal: match.terminalId };
  return { branch: "pane", command: "pane.focus", args };
}
