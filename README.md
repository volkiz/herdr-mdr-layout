# MDR — a Herdr app layout

![MDR](mdr/preview.png)

**A theme for innies who love to refine data.**

The work is mysterious and important. Your terminals sit in one tidy file, your spaces live in five bins, and when nothing is open the numbers drift until one of them feels scary.

- No sidebar, no tab bar. Just the work.
- Click a bin: the flaps swing open and your tabs rise out as files.
- Watch "% Complete" climb as your agents finish.
- `mdr-refine`: a small number-sorting break. Not a Waffle Party, but still.

*Your outie has no idea how many tabs you left open.*

The full brief is in [mdr/RECIPE.md](mdr/RECIPE.md).

## Install

Copy the `layouts/`, `themes/` and `mods/` folders inside `mdr/` into `~/.config/herdr-app/`, then:

```sh
herdr-app do layout.switch '{"name":"mdr"}'
herdr-app do app.theme '{"name":"mdr"}'
```

## License

The Montserrat font is distributed under the SIL Open Font License (`mdr/mods/mdr/fonts/OFL.txt`).

This is a fan work. It is not affiliated with any TV series or production company.
