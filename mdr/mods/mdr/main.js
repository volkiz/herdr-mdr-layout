// MDR chrome: props.role "header" (file name, globe, % complete),
// "bins" (five bins, one per space) or "lid" (the popup above a clicked bin: the flaps open and
// the space's tabs rise out as files) or "numbers" (the drifting digits shown while no
// space is open).

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, spaces, run, props, settings, setAgentOrder, openOverlay, closeOverlay, window, home } from "herdr";

const FG = "#c8f4fc";
const BG = "#01223d";
const DEEP = "#00182d";
const CYAN = "#50c5e4";
const ALERT = "#f17e7e";
const DIM = "#4a7a94";
const PASTELS = ["#a8e6b0", "#f5e09a", "#e8dfe6", "#62c8f2"]; // file colours, in tab order
const BINS = 5;
const OVERHANG = 0.45; // how far an open flap reaches past its bin, in bin widths
const FILE = 44;
const MAX_FILES = 7;
const RISE = 280;
const CELL = 56;
const HEAD = 44; // the lid's title box: space name and +
const panelHeight = (n) => 12 + HEAD + Math.min(n, MAX_FILES) * FILE;

const complete = (a) => a.status === "done" || a.status === "idle";

export default class Mdr extends View {
  init(_props, cx) {
    this.width = 0;
    this.frame = 0;
    this.risen = false;
    this.closing = null; // tab whose × was pressed once
    this.cells = [];
    this.cluster = null;
    if (props()?.role === "numbers") cx.timer.every(2600, (cx) => this.pickCluster(cx));
    if (props()?.role === "lid") this.flap(cx, 1, () => { this.risen = true; });
  }

  // Steps the flaps one frame at a time towards open (+1) or closed (-1).
  flap(cx, step, then) {
    const next = this.frame + step;
    if (next < 0 || next > 3) {
      then();
      cx.notify();
      return;
    }
    cx.timer.after(60, (cx) => {
      this.frame = next;
      cx.notify();
      this.flap(cx, step, then);
    });
  }

  shut(cx) {
    this.risen = false;
    cx.notify();
    cx.timer.after(RISE, (cx) => this.flap(cx, -1, () => closeOverlay(props().overlay)));
  }

  openLid(space, bounds) {
    const zoom = settings().zoom || 1;
    const w = bounds.width / zoom;
    const k = w / 240; // the flap art is drawn for a 240 px bin
    const height = Math.max(panelHeight(space ? space.tabs.length : 0) + 3 * k, 124 * k);
    // Open flaps reach past the bin. Keep the popup inside the window, or Herdr
    // would move it off the bin.
    const left = Math.max(0, bounds.x - bounds.width * 0.41);
    const right = Math.min(this.width * zoom, bounds.x + bounds.width * 1.41);
    openOverlay({
      mod: "mdr", kind: "popup", frame: "none",
      props: { role: "lid", space: space?.id ?? null, w, off: (bounds.x - left) / zoom, span: (right - left) / zoom, height },
      // Herdr scales an overlay's size by the zoom itself; `at` is taken as it is.
      width: (right - left) / zoom, height,
      at: { x: left, y: bounds.y - (height - 3 * k) * zoom },
    });
  }

  lid() {
    // An empty bin has no space: its lid holds one button that makes one.
    const empty = !props().space;
    const space = empty ? { tabs: [] } : spaces().find((s) => s.id === props().space);
    if (!space) return div();
    const full = panelHeight(space.tabs.length);
    const { w, off, span, height } = props();
    const k = w / 240;
    const hidden = space.tabs.length - MAX_FILES;

    const file = (tab) => v_flex().id(`file-${tab.id}`).h(FILE).pt(8).px(10).cursor_pointer()
      .on_click((_, cx) => {
        cx.stop_propagation();
        run("space.select", { id: space.id });
        run("tab.select", { id: tab.id });
        closeOverlay(props().overlay);
      })
      .child(h_flex().h(36).bg(PASTELS[(tab.index - 1) % PASTELS.length]).px(8).gap(8).items_center()
        .child(div().w(10).text_size(10).text_color(DEEP).child(tab.active ? "▶" : ""))
        .child(div().flex_1().text_size(13).font_bold().text_color(DEEP).truncate()
          .child((!tab.named && agents().find((a) => a.tab === tab.id)?.title) || (tab.named ? tab.name : `FILE ${String(tab.index).padStart(2, "0")}`)))
        .child(div().text_size(11).text_color(tab.status === "blocked" ? "#b3261e" : DEEP).font_bold()
          .child((tab.status ?? "").toUpperCase()))
        // Closing ends the terminals, so it takes a second press.
        .child(div().id(`close-${tab.id}`).px(6).text_size(this.closing === tab.id ? 11 : 18).font_bold()
          .text_color(this.closing === tab.id ? "#b3261e" : DEEP)
          .child(this.closing === tab.id ? "CLOSE?" : "×")
          .on_click((_, cx) => {
            cx.stop_propagation();
            if (this.closing === tab.id) run("tab.close", { id: tab.id });
            this.closing = this.closing === tab.id ? null : tab.id;
            cx.notify();
          })));

    // Double outline title box. Its + opens the same menu as the tab bar's +, which
    // acts on the shown space, so show this one first.
    const title = () => div().h(HEAD - 6).m(5).mb(0).border_2().border_color(FG).p(2)
      .child(h_flex().size_full().border_1().border_color(FG).items_center()
        .child(div().w(30))
        .child(div().flex_1().flex().justify_center().text_size(16).font_bold().text_color(FG).truncate()
          .child(space.name))
        .child(div().id("new-tab").w(30).h_full().flex().items_center().justify_center().cursor_pointer()
          .hover((s) => s.bg(BG)).text_size(20).font_bold().text_color(FG).child("+")
          .on_click((_, cx) => {
            cx.stop_propagation();
            run("space.select", { id: space.id });
            openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 });
            closeOverlay(props().overlay);
          })));

    const flap = (side, left) => svg(`mods/mdr/lid-${side}-${this.frame}.svg`)
      .absolute().bottom(0).left(left).w(248 * k).h(124 * k).text_color(FG);

    // Same double outline box as the title of a filled lid.
    const newSpace = div().id("new-space").h(HEAD - 6).m(5).mb(0).border_2().border_color(FG).p(2).cursor_pointer()
      .on_click((_, cx) => {
        cx.stop_propagation();
        run("space.new", { folder: home(), machine: "" });
        closeOverlay(props().overlay);
      })
      .child(div().size_full().border_1().border_color(FG).flex().items_center().justify_center()
        .hover((s) => s.bg(BG)).text_size(16).font_bold().text_color(FG).child("+ NEW SPACE"));

    return div().id("lid").relative().w(span).h(height).on_click((_, cx) => this.shut(cx))
      .child(v_flex().absolute().bottom(3 * k).left(off).w(w).h(full).justify_end().overflow_hidden()
        .child(v_flex().id("files").w_full().h(this.risen ? full : 0).transition("height", RISE)
          .overflow_hidden().bg(DEEP).border_2().border_color(FG)
          .when(!empty, (el) => el.child(title()))
          .children(space.tabs.slice(0, MAX_FILES).map(file))
          .when(hidden > 0, (el) => el.child(div().px(10).text_size(11).text_color(DIM).child(`+${hidden}`)))
          .when(empty, (el) => el.child(newSpace))))
      .child(flap("left", off - 124 * k))
      .child(flap("right", off + w - 124 * k));
  }

  pickCluster(cx) {
    if (!this.cols) return;
    this.cluster = { c: Math.floor(Math.random() * this.cols), r: Math.floor(Math.random() * this.rows) };
    cx.notify();
  }

  numbers() {
    const zoom = settings().zoom || 1;
    const cols = (this.cols = Math.floor((this.size?.width ?? 0) / zoom / CELL));
    const rows = (this.rows = Math.floor((this.size?.height ?? 0) / zoom / CELL));
    while (this.cells.length < cols * rows) {
      this.cells.push({
        d: Math.floor(Math.random() * 10),
        prop: Math.random() < 0.5 ? "top" : "left",
        period: 1800 + Math.floor(Math.random() * 2600),
      });
    }

    const cell = (c, r) => {
      const { d, prop, period } = this.cells[r * cols + c];
      // Cells around the cluster centre swell and shake, the nearest the most.
      const near = this.cluster ? Math.hypot(c - this.cluster.c, r - this.cluster.r) : 9;
      const scary = near < 2.3;
      return div().id(`n${c}-${r}`).relative().w(CELL).h(CELL)
        .child(div().id("digit").absolute().top(0).left(0).w(CELL).h(CELL).flex().items_center().justify_center()
          .text_size(scary ? 40 - near * 8 : 20).font_semibold().text_color(FG).child(String(d))
          .hover((s) => s.text_size(36))
          .loop(prop, { from: -(scary ? 6 : 3), to: scary ? 6 : 3, period: scary ? 420 : period }));
    };

    return v_flex().id("numbers").size_full().items_center().justify_center().overflow_hidden()
      .on_size_change((size, cx) => { this.size = size; cx.notify(); })
      .children([...Array(rows).keys()].map((r) => h_flex().children([...Array(cols).keys()].map((c) => cell(c, r)))));
  }

  // The numbers take the terminal's place while no space is open. Only the header
  // calls this, so one copy drives the switch.
  stage(cx) {
    const child = spaces().length ? "main" : "idle";
    if (child === this.shown) return;
    this.shown = child;
    cx.timer.after(1, () => run("layout.select", { stack: "stage", child }));
  }

  render(cx) {
    if (props()?.role === "numbers") return this.numbers();
    if (props()?.role !== "bins" && props()?.role !== "lid") this.stage(cx);
    if (props()?.role === "lid") return this.lid();
    const root = (props()?.role === "bins" ? this.bins() : this.header())
      .id("root")
      .on_size_change((size, cx) => {
        this.width = size.width / (settings().zoom || 1);
        cx.notify();
      });
    return root;
  }

  header() {
    const space = spaces().find((s) => s.active);
    const list = agents();
    const pct = list.length ? Math.round((100 * list.filter(complete).length) / list.length) : 100;
    return h_flex().size_full().bg(DEEP).px(16).gap(12).items_center()
      .child(
        // Double outline box, like the terminal's title strip.
        div().flex_1().h(52).border_2().border_color(FG).p(3).child(
          h_flex().size_full().border_1().border_color(FG).px(18).items_center().justify_between()
            .child(div().text_size(26).font_bold().text_color(FG).truncate().child(space?.name ?? "Untitled"))
            .child(svg("mods/mdr/globe.svg").size(34).text_color(FG))
            .child(h_flex().gap(16).items_center()
              .child(div().text_size(26).font_extrabold().text_color(FG).child(`${pct}% Complete`))
              .when(!!window()?.buttons, (el) => el.child(this.windowButtons())))));
  }

  // The layout has no tab bar and no title bar, so the header carries these.
  windowButtons() {
    const button = (id, icon, command) => div().id(id).w(36).h(36).flex().items_center().justify_center()
      .cursor_pointer().hover((s) => s.bg(BG))
      .child(svg(`mods/mdr/${icon}.svg`).size(16).text_color(FG))
      .on_click(() => run(command));
    return h_flex()
      .child(button("minimize", "win-min", "window.minimize"))
      .child(button("maximize", window().maximized ? "win-restore" : "win-max", "window.maximize"))
      .child(button("close-window", "win-close", "window.close"));
  }

  bins() {
    const list = spaces();
    const all = agents();
    setAgentOrder(all.map((a) => a.address));
    const gap = 28;
    const binW = Math.max(60, (this.width - gap * (BINS - 1)) / (BINS + 2 * OVERHANG));
    // Room at both ends so the outer bins' flaps stay on screen.
    const side = binW * OVERHANG;
    // More than five spaces: show the group of five the active one is in.
    const first = Math.floor(Math.max(0, list.findIndex((s) => s.active)) / BINS) * BINS;

    const bin = (n) => {
      const space = list[first + n];
      const own = space ? all.filter((a) => a.space === space.id) : [];
      const share = own.length ? own.filter(complete).length / own.length : 0;
      const color = !space ? DIM : space.status === "blocked" ? ALERT : FG;
      const lit = space?.active;
      const number = String(first + n + 1).padStart(2, "0");

      let fill = div().absolute().top(2).left(2).h(16).bg(color).w((binW - 6) * share);
      if (space?.status === "working") fill = fill.w(binW - 6).loop("opacity", { from: 0.1, to: 0.5, period: 1800 });
      else if (space?.status === "blocked") fill = fill.w(binW - 6).loop("opacity", { from: 0.2, to: 0.8, period: 900 });

      return v_flex().id(`bin-${n}`).flex_1().gap(6).cursor_pointer()
        .on_mouse_down("left", (event) => { if (event.bounds) this.openLid(space, event.bounds); })
        .child(h_flex().h(34).border_2().border_color(color).bg(lit ? FG : BG).px(10).items_center().justify_center()
          .child(div().text_size(17).font_bold().text_color(lit ? BG : color).truncate()
            .child(space ? `${number}  ${space.name}` : number)))
        .child(div().relative().h(24).border_2().border_color(color)
          .child(fill)
          .child(div().absolute().top(1).left(8).text_size(13).font_bold()
            .text_color(share > 0.1 && space?.status !== "working" ? DEEP : color)
            .child(space ? `${Math.round(share * 100)}%` : "")));
    };

    return v_flex().size_full().bg(DEEP).border_t_2().border_color(FG).px(side).pt(10).pb(8)
      .child(h_flex().gap(gap).children([...Array(BINS).keys()].map(bin)));
  }
}
