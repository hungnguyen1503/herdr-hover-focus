import test from "node:test";
import assert from "node:assert/strict";
import { decideTarget, findNode } from "../mods/hover-focus/focus.js";

function makeLayout({ sidebarHidden = false, panelHidden = true, sidebarPx = 268, panelPx = 368, headerPosition = "top" } = {}) {
  return {
    id: "root",
    type: "row",
    divider: { width: 1, color: "border" },
    children: [
      {
        id: "sidebar",
        type: "column",
        size: { px: sidebarPx },
        hidden: sidebarHidden,
        children: [
          { id: "brand", type: "block", size: { px: 46 } },
          {
            id: "sidebar-lists",
            type: "column",
            children: [
              { id: "spaces", type: "block", content: { mod: "spaces" } },
              { id: "agents", type: "block", content: { mod: "agents" } },
              { id: "scope", type: "block", content: { mod: "scope" } },
            ],
          },
          { id: "sidebar-footer", type: "block", size: { px: 69 } },
        ],
      },
      {
        id: "work",
        type: "column",
        children: [
          { id: "tabs", type: "block", size: { px: 39 } },
          {
            id: "work-body",
            type: "row",
            padding: 8,
            gap: 8,
            children: [
              {
                id: "main",
                type: "block",
                content: {
                  tab: "active",
                  pane: {
                    gap: 8,
                    header: { content: { mod: "hover-focus" }, height: 30, position: headerPosition },
                  },
                },
              },
              {
                id: "panel",
                type: "column",
                hidden: panelHidden,
                size: { px: panelPx },
                children: [
                  {
                    id: "panel-body",
                    type: "stack",
                    active: "files",
                    children: [
                      { id: "files", type: "block", content: { mod: "customize-files" } },
                      { id: "changes", type: "block", content: { mod: "customize-changes" } },
                    ],
                  },
                ],
              },
            ],
          },
          { id: "status", type: "block", size: { px: 28 } },
        ],
      },
    ],
  };
}

const VIEWPORT = { width: 1280, height: 720 };

function makeSplitInstances({ panelOpen = false } = {}) {
  // With sidebar 268 + divider 1 + padding 8 = 277; right edge 1280 - 8 = 1272 (or - 368 - 8 = 896 when panel open).
  const totalWorkW = panelOpen ? 896 - 277 : 1272 - 277;
  const gap = 8;
  const leftW = Math.floor((totalWorkW - gap) / 2);
  const rightW = totalWorkW - gap - leftW;
  const leftX = 277;
  const rightX = leftX + leftW + gap;

  return new Map([
    [
      "pane-left",
      {
        paneId: "pane-left",
        terminalId: "t1",
        bounds: { x: leftX, y: 47, width: leftW, height: 30 },
      },
    ],
    [
      "pane-right",
      {
        paneId: "pane-right",
        terminalId: "t2",
        bounds: { x: rightX, y: 47, width: rightW, height: 30 },
      },
    ],
  ]);
}

function makeFocused(paneId) {
  return {
    space: "sp1",
    tab: "tab1",
    pane: paneId,
    terminal: paneId === "pane-left" ? "t1" : "t2",
    shown: null,
    agent: null,
    cwd: "C:/work",
    selection: null,
  };
}

test("layout tree finds nested panel under work > work-body > panel", () => {
  const layoutObj = makeLayout({ panelHidden: false });
  assert.equal(layoutObj.children[1].children.find((c) => c.id === "panel"), undefined);
  const realPanel = findNode(layoutObj, "panel");
  assert.ok(realPanel);
  assert.equal(realPanel.id, "panel");
  assert.equal(realPanel.hidden, false);
});

test("reported sequence: left -> right -> sidebar -> right panel -> outside -> external focus change", () => {
  const layoutClosedPanel = makeLayout({ panelHidden: true });
  const layoutOpenPanel = makeLayout({ panelHidden: false });
  const splitClosed = makeSplitInstances({ panelOpen: false });
  const splitOpen = makeSplitInstances({ panelOpen: true });

  // 1. Over left pane when right pane is focused -> focuses left pane (pane.focus, never pane.go)
  let res = decideTarget(
    { position: { x: 400, y: 60 }, bounds: splitClosed.get("pane-left").bounds },
    splitClosed,
    layoutClosedPanel,
    makeFocused("pane-right"),
    { viewport: VIEWPORT }
  );
  assert.deepEqual(res, { branch: "pane", command: "pane.focus", args: { pane: "pane-left" } });
  assert.notEqual(res.command, "pane.go");

  // 2. Repeated move over already-focused left pane is idempotent (null)
  res = decideTarget(
    { position: { x: 420, y: 200 }, bounds: splitClosed.get("pane-left").bounds },
    splitClosed,
    layoutClosedPanel,
    makeFocused("pane-left"),
    { viewport: VIEWPORT }
  );
  assert.equal(res, null);

  // 3. Move over right pane (terminal body below header) -> focuses right pane
  res = decideTarget(
    { position: { x: 950, y: 300 }, bounds: splitClosed.get("pane-right").bounds },
    splitClosed,
    layoutClosedPanel,
    makeFocused("pane-left"),
    { viewport: VIEWPORT }
  );
  assert.deepEqual(res, { branch: "pane", command: "pane.focus", args: { pane: "pane-right" } });

  // 4. Move into sidebar x-range (Spaces, Agents, Scope) -> null, never pane.go
  for (const posY of [60, 140, 280, 480, 620]) {
    res = decideTarget(
      { position: { x: 120, y: posY }, bounds: splitClosed.get("pane-right").bounds },
      splitClosed,
      layoutClosedPanel,
      makeFocused("pane-right"),
      { viewport: VIEWPORT }
    );
    assert.equal(res, null);
  }

  // 5. Open right panel: pointer over right panel (x >= 896) -> null, never falls back to `this` or pane.go
  for (const pos of [
    { x: 904, y: 60 },
    { x: 1050, y: 250 },
    { x: 1240, y: 500 },
  ]) {
    res = decideTarget(
      { position: pos, bounds: splitOpen.get("pane-right").bounds },
      splitOpen,
      layoutOpenPanel,
      makeFocused("pane-left"),
      { viewport: VIEWPORT }
    );
    assert.equal(res, null);
  }

  // Even if right pane bounds temporarily look stale (pre-resize) while layout panel is open, layout exclusion still blocks panel hits
  res = decideTarget(
    { position: { x: 1050, y: 250 }, bounds: splitClosed.get("pane-right").bounds },
    splitClosed,
    layoutOpenPanel,
    makeFocused("pane-left"),
    { viewport: VIEWPORT }
  );
  assert.equal(res, null);

  // 6. Positions outside pane regions: tabs bar (above), status bar (below all panes), inter-pane gap
  for (const pos of [
    { x: 400, y: 20 },   // tabs bar
    { x: 400, y: 42 },   // top padding
    { x: 400, y: 685 },  // bottom padding
    { x: 400, y: 705 },  // status bar (below panes)
    { x: 773, y: 250 },  // inter-pane gap
  ]) {
    res = decideTarget(
      { position: pos, bounds: splitClosed.get("pane-left").bounds },
      splitClosed,
      layoutClosedPanel,
      makeFocused("pane-right"),
      { viewport: VIEWPORT }
    );
    assert.equal(res, null);
  }

  // 7. After external focus change (e.g. clicking sidebar or pressing alt+1), no sticky state corrupts targeting
  const externallyFocused = makeFocused("pane-left");
  assert.equal(
    decideTarget({ position: { x: 120, y: 300 } }, splitClosed, layoutClosedPanel, externallyFocused, { viewport: VIEWPORT }),
    null
  );
  assert.equal(
    decideTarget({ position: { x: 400, y: 300 } }, splitClosed, layoutClosedPanel, externallyFocused, { viewport: VIEWPORT }),
    null
  );
  assert.deepEqual(
    decideTarget({ position: { x: 950, y: 300 } }, splitClosed, layoutClosedPanel, externallyFocused, { viewport: VIEWPORT }),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-right" } }
  );
});

test("vertical splits and insertion-order independence", () => {
  const layoutObj = makeLayout();
  const forward = new Map([
    ["pane-top", { paneId: "pane-top", terminalId: "t1", bounds: { x: 277, y: 47, width: 995, height: 30 } }],
    ["pane-bottom", { paneId: "pane-bottom", terminalId: "t2", bounds: { x: 277, y: 370, width: 995, height: 30 } }],
  ]);
  const reversed = new Map([
    ["pane-bottom", forward.get("pane-bottom")],
    ["pane-top", forward.get("pane-top")],
  ]);

  for (const instances of [forward, reversed]) {
    assert.deepEqual(
      decideTarget({ position: { x: 500, y: 200 } }, instances, layoutObj, makeFocused("pane-bottom"), { viewport: VIEWPORT }),
      { branch: "pane", command: "pane.focus", args: { pane: "pane-top" } }
    );
    assert.equal(
      decideTarget({ position: { x: 500, y: 365 } }, instances, layoutObj, makeFocused("pane-top"), { viewport: VIEWPORT }),
      null
    );
    assert.deepEqual(
      decideTarget({ position: { x: 500, y: 500 } }, instances, layoutObj, makeFocused("pane-top"), { viewport: VIEWPORT }),
      { branch: "pane", command: "pane.focus", args: { pane: "pane-bottom" } }
    );
  }
});

test("guards: disabled, pressed_button drag, overlay/null focused, hidden sidebar, zoomed pane", () => {
  const layoutObj = makeLayout();
  const instances = makeSplitInstances();

  assert.equal(
    decideTarget({ position: { x: 950, y: 200 } }, instances, layoutObj, makeFocused("pane-left"), { enabled: false, viewport: VIEWPORT }),
    null
  );
  assert.equal(
    decideTarget({ position: { x: 950, y: 200 }, pressed_button: "left" }, instances, layoutObj, makeFocused("pane-left"), { viewport: VIEWPORT }),
    null
  );
  // A pane-less focused() (sidebar/panel holds the keyboard) must NOT suppress hover: that is the
  // reported "after I click Spaces/Agents/Scope, hover stops working" case.
  assert.deepEqual(
    decideTarget({ position: { x: 950, y: 200 } }, instances, layoutObj, { space: "sp1", tab: "tab1", pane: null, terminal: null }, { viewport: VIEWPORT }),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-right" } }
  );
  // …and { view: "sidebar-lists" } at x=300, y=400 (with panel open) or null focused() likewise
  assert.deepEqual(
    decideTarget(
      { position: { x: 300, y: 400 } },
      makeSplitInstances({ panelOpen: true }),
      makeLayout({ panelHidden: false }),
      { view: "sidebar-lists" },
      { viewport: { width: 1295, height: 735 } }
    ),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-left" } }
  );
  assert.deepEqual(
    decideTarget({ position: { x: 400, y: 300 } }, instances, layoutObj, null, { viewport: VIEWPORT }),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-left" } }
  );
  // Positions outside every pane column still stay null even with no pane focused
  assert.equal(
    decideTarget({ position: { x: 120, y: 300 } }, instances, layoutObj, null, { viewport: VIEWPORT }),
    null
  );
  assert.equal(
    decideTarget({ position: { x: 400, y: 20 } }, instances, layoutObj, null, { viewport: VIEWPORT }),
    null
  );

  // Hidden sidebar allows left pane starting at x=8
  const hiddenSidebarLayout = makeLayout({ sidebarHidden: true });
  const wideLeft = new Map([
    ["pane-left", { paneId: "pane-left", terminalId: "t1", bounds: { x: 8, y: 47, width: 620, height: 30 } }],
    ["pane-right", { paneId: "pane-right", terminalId: "t2", bounds: { x: 636, y: 47, width: 636, height: 30 } }],
  ]);
  assert.deepEqual(
    decideTarget({ position: { x: 100, y: 200 } }, wideLeft, hiddenSidebarLayout, makeFocused("pane-right"), { viewport: VIEWPORT }),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-left" } }
  );

  // Zoomed pane suppresses stale background pane bounds in the same tab
  const panesList = [
    { pane: "pane-left", tab: "tab1", zoomed: true },
    { pane: "pane-right", tab: "tab1", zoomed: false },
  ];
  const zoomedInstances = new Map([
    ["pane-left", { paneId: "pane-left", terminalId: "t1", bounds: { x: 277, y: 47, width: 995, height: 30 } }],
    ["pane-right", { paneId: "pane-right", terminalId: "t2", bounds: { x: 780, y: 47, width: 492, height: 30 } }],
  ]);
  assert.equal(
    decideTarget({ position: { x: 950, y: 200 } }, zoomedInstances, layoutObj, makeFocused("pane-left"), { viewport: VIEWPORT, panes: panesList }),
    null
  );
});

test("4-arg signature without viewport and bottom header position", () => {
  const layoutOpenPanel = makeLayout({ panelHidden: false });
  const splitOpen = makeSplitInstances({ panelOpen: true });

  // 4-arg call without viewport still excludes sidebar, panel, and tabs, and targets left/right panes
  assert.deepEqual(
    decideTarget({ position: { x: 400, y: 200 } }, splitOpen, layoutOpenPanel, makeFocused("pane-right")),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-left" } }
  );
  assert.equal(
    decideTarget({ position: { x: 1050, y: 200 } }, splitOpen, layoutOpenPanel, makeFocused("pane-left")),
    null
  );
  assert.equal(
    decideTarget({ position: { x: 120, y: 200 } }, splitOpen, layoutOpenPanel, makeFocused("pane-right")),
    null
  );
  assert.equal(
    decideTarget({ position: { x: 400, y: 20 } }, splitOpen, layoutOpenPanel, makeFocused("pane-right")),
    null
  );

  // Bottom header position: header sits at bottom of each pane
  const bottomLayout = makeLayout({ headerPosition: "bottom" });
  const bottomInstances = new Map([
    ["pane-top", { paneId: "pane-top", terminalId: "t1", bounds: { x: 277, y: 332, width: 995, height: 30 } }],
    ["pane-bottom", { paneId: "pane-bottom", terminalId: "t2", bounds: { x: 277, y: 654, width: 995, height: 30 } }],
  ]);
  assert.deepEqual(
    decideTarget({ position: { x: 500, y: 150 } }, bottomInstances, bottomLayout, makeFocused("pane-bottom"), { viewport: VIEWPORT }),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-top" } }
  );
  assert.deepEqual(
    decideTarget({ position: { x: 500, y: 500 } }, bottomInstances, bottomLayout, makeFocused("pane-top"), { viewport: VIEWPORT }),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-bottom" } }
  );
  assert.equal(
    decideTarget({ position: { x: 500, y: 365 } }, bottomInstances, bottomLayout, makeFocused("pane-top"), { viewport: VIEWPORT }),
    null
  );
});

test("window-wide bounds fallback: single pane, hovered header, and ambiguous split", () => {
  const layoutObj = makeLayout({ panelHidden: false });
  const winBounds = { x: 0, y: 0, width: VIEWPORT.width, height: VIEWPORT.height };

  // Single pane with window-wide bounds still focuses within work-body, not sidebar/panel/tabs
  const single = new Map([
    ["pane-only", { paneId: "pane-only", terminalId: "t1", bounds: winBounds }],
  ]);
  assert.deepEqual(
    decideTarget({ position: { x: 400, y: 300 } }, single, layoutObj, { view: "sidebar-lists" }, { viewport: VIEWPORT }),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-only" } }
  );
  assert.equal(
    decideTarget({ position: { x: 1000, y: 300 } }, single, layoutObj, { view: "sidebar-lists" }, { viewport: VIEWPORT }),
    null
  );

  // Split panes with window-wide bounds use hovered header when present, else strict no-op (never insertion order)
  const splitWide = new Map([
    ["pane-left", { paneId: "pane-left", terminalId: "t1", bounds: winBounds, hovered: false }],
    ["pane-right", { paneId: "pane-right", terminalId: "t2", bounds: winBounds, hovered: true }],
  ]);
  assert.deepEqual(
    decideTarget({ position: { x: 750, y: 55 } }, splitWide, layoutObj, makeFocused("pane-left"), { viewport: VIEWPORT }),
    { branch: "pane", command: "pane.focus", args: { pane: "pane-right" } }
  );

  const splitUnhovered = new Map([
    ["pane-left", { paneId: "pane-left", terminalId: "t1", bounds: winBounds, hovered: false }],
    ["pane-right", { paneId: "pane-right", terminalId: "t2", bounds: winBounds, hovered: false }],
  ]);
  assert.equal(
    decideTarget({ position: { x: 750, y: 300 } }, splitUnhovered, layoutObj, makeFocused("pane-left"), { viewport: VIEWPORT }),
    null
  );
});
