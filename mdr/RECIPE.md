# MDR

A navy retro terminal. A double-outlined file header on top, one terminal tab filling the window, and five numbered bins along the bottom, one per space. No sidebar, tab bar or title bar. Clicking a bin swings two flaps open and the space's tabs rise out as pastel files. With no space open, a field of drifting digits replaces the terminal.

![MDR](preview.png)

## What you see

- **Header**, 72px, `#00182d`: a 52px double outline box in `#c8f4fc`. Inside: the active space's name (26px bold), a 34px line globe in the middle, "N% Complete" (26px extrabold), then minimize, maximize and close. Dragging it moves the window.
- **Stage**: the active tab over a navy scanline picture with a soft centre glow. Panes are see-through with a 2px `#c8f4fc` border; the focused one is `#50c5e4`.
- **Bins**, 86px, 2px top rule: five columns, 28px apart, with 0.45 of a bin free at each end for the flaps. Each is a 34px box "01  name" (17px bold) over a 24px progress bar with a percentage. The active space's box is filled `#c8f4fc`. Empty bins are dim `#4a7a94` and show only the number.
- **Fonts**: Montserrat for chrome, JetBrains Mono in terminals.

## How it behaves

- **% Complete** is the share of all agents that are `done` or `idle`; 100 with no agents. A bin's bar is that share for its space.
- **working**: the bar is full and breathes (1.8s). **blocked**: box, bar and text turn `#f17e7e`, the bar pulses (0.9s). **done**, **idle**: they fill the bar.
- **Click a bin**: flaps open in four 60ms frames, then the panel rises (280ms). On top is a double outline title box with the space name and `+`, which shows that space and opens Herdr's new-tab menu. Under it, one 36px file per tab, coloured in order `#a8e6b0`, `#f5e09a`, `#e8dfe6`, `#62c8f2`: `▶` on the active tab, the agent's title (or tab name, or "FILE 02"), its status (`#b3261e` when blocked) and `×`.
- **Click a file**: goes to that tab. **×** turns into "CLOSE?"; a second press closes the tab.
- **Click an empty bin**: the lid holds one "+ NEW SPACE" box, which makes a space with a terminal in the home folder.
- **Click elsewhere** on the lid: the panel sinks and the flaps close.
- **No spaces**: digits on a 56px grid, each drifting slowly. Every 2.6s a cluster swells and shakes. Hover enlarges a digit.
- **mdr-refine** (optional): "MDR" in the command palette opens a dialog of digits; click to select them, Esc closes. It only counts selections.

## Built from

- Layout: column of `header` (mod `mdr`, role `header`), stack `stage` (`main`: the tab, `idle`: role `numbers`), and `bins` (role `bins`).
- `mods/mdr`, one View with roles `header`, `bins`, `numbers` and `lid` (a `frame: "none"` popup). Art: `crt.png`, `globe.svg`, `lid-{left,right}-{0..3}.svg`, four window icons, the picker `preview.svg`, Montserrat (OFL).
- Uses `agents`, `spaces`, `home`, `window`, `setAgentOrder`, `openOverlay`, `closeOverlay`; runs `space.select`, `space.new`, `tab.select`, `tab.close`, `layout.select`, `window.minimize`, `window.maximize`, `window.close`.
- Shipped mod: `new-menu`.
- Theme: `themes/mdr.json`. A gallery add copies only `layouts/` and `mods/`, so **also copy `themes/mdr.json`**, or write a navy theme (`#01223d` ground, `#c8f4fc` ink, `#50c5e4` accent).
- No network, no programs, no files outside its own folders.

## Watch out

- A View's `close(cx)` is a Herdr lifecycle hook. Name the lid's closing method something else.
- Herdr scales an overlay's `width` and `height` by the zoom, but takes `at` as it is. Scaling the size yourself makes the fifth lid slide off its bin.
- Keep the lid popup inside the window, or Herdr moves it off its bin.
- A popup with only absolute children needs an explicit width and height.
- Only the header switches the stage, so one copy drives it.
- A theme picked in the theme picker overrides the layout's theme.
- Limits: a lid lists 7 tabs, the rest only as "+N". The bins show the group of five spaces that holds the active one; other groups are reached with Herdr's own space switching.

## Done when

- Five bins show, and the active space's box is filled.
- Clicking the first and fifth bins opens flaps that sit on the box corners.
- A file click shows that tab; two presses on `×` close it.
- "+ NEW SPACE" on an empty bin opens a terminal in a new space.
- Closing every space shows the digits; making one brings the terminal back.
