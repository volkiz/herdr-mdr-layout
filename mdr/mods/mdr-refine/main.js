// Refinement screen: a grid of digits; a few "scary" ones drift with one of four
// tempers. Click to select them. Esc closes. Animation is native (.loop), no timers.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { props, closeOverlay, settings } from "herdr";

const FG = "#c8f4fc";
const CYAN = "#50c5e4";
const CELL = 34;
// Temper motions: property, swing in px, period in ms.
const TEMPERS = [
  ["top", 3, 3400],
  ["left", 2, 550],
  ["top", 1, 140],
  ["left", 4, 1600],
];

export default class Refine extends View {
  init(_props, cx) {
    this.cells = [];
    this.selected = new Set();
    this.h = cx.focus_handle();
    this.h.focus();
  }

  fill(n) {
    while (this.cells.length < n) {
      const scary = Math.random() < 0.07;
      this.cells.push({ d: Math.floor(Math.random() * 10), t: scary ? Math.floor(Math.random() * 4) : -1 });
    }
  }

  render() {
    const zoom = settings().zoom || 1;
    const w = (this.size?.width ?? 1000 * zoom) / zoom;
    const h = (this.size?.height ?? 640 * zoom) / zoom;
    const cols = Math.max(1, Math.floor((w - 40) / CELL));
    const rows = Math.max(1, Math.floor((h - 90) / CELL));
    this.fill(cols * rows);

    const cell = (i) => {
      const { d, t } = this.cells[i];
      const on = this.selected.has(i);
      let digit = div().absolute().top(0).left(0).w(CELL).h(CELL).flex().items_center().justify_center()
        .text_size(on ? 24 : 20).font_semibold().text_color(on ? "#ffffff" : FG).child(String(d));
      if (t >= 0 && !on) {
        const [prop, amp, period] = TEMPERS[t];
        digit = digit.loop(prop, { from: -amp, to: amp, period });
      }
      return div().id(`c${i}`).relative().w(CELL).h(CELL).cursor_pointer()
        .on_click((_e, cx) => {
          on ? this.selected.delete(i) : this.selected.add(i);
          cx.notify();
        })
        .child(digit);
    };

    const grid = [];
    for (let r = 0; r < rows; r++)
      grid.push(h_flex().children([...Array(cols).keys()].map((c) => cell(r * cols + c))));

    return v_flex().id("root").size_full().bg("#01223d").p(20).gap(10)
      .track_focus(this.h)
      .on_key_down((e) => { if (e.key === "escape") closeOverlay(props().overlay); })
      .on_size_change((size, cx) => { this.size = size; cx.notify(); })
      .child(h_flex().justify_between().border_b_2().border_color(FG).pb(6)
        .child(div().text_size(18).font_bold().text_color(FG).child("MDR"))
        .child(div().text_size(14).text_color(CYAN).child(`${this.selected.size} refined · Esc`)))
      .child(v_flex().flex_1().items_center().overflow_hidden().children(grid));
  }
}
