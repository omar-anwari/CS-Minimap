# CS2 radar preview

Set up your CS2 radar without starting the game. Change a setting, see the radar update, then copy the console line into CS2.

The preview uses the formulas, sizes, colours and defaults from CS2's own files (patch 1.42.0.2, 16 Dec 2026). A few details are still estimates; see [Accuracy](#accuracy).

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000.

## Put it online

```
npm run build
```

This makes an `out` folder with the finished site. Upload what's inside it to any static host. It has to sit at the root of a domain or subdomain, not in a subfolder.

## What you can do

- Change every setting in the game's Radar menu, plus `cl_hud_color` and the console-only `cl_radar_icon_scale_min`.
- Preview on 12 maps, from mid-map or either spawn, facing any direction. Nuke, Vertigo and Train also have a spot on their other floor.
- See the radar with the scoreboard open or the alternate zoom key held.
- Show enemies as spotted, last seen or just killed, a dead teammate, a teammate's ping, and how far your footsteps or shots carry.
- See the bomb carried, dropped or planted, and hostages waiting or being carried on Office and Italy.
- Copy one console line with all your settings, or only the ones that differ from CS2's defaults.
- Load your current settings by pasting lines from your config.
- Share a setup as a link.

Your settings are saved in your browser. **Reset** goes back to CS2's defaults.

## Accuracy

Zoom, centring, dynamic zoom, icons, icon scaling, colours and defaults are read from the game files. Blur strength and the look of the blended map are estimates.

The preview is a still: marks that fade in the game, like deaths, "?" marks and pings, stay on screen. Voice chat, defuse kit and decoy icons aren't drawn.

[CALIBRATION.md](CALIBRATION.md) lists the source of each value and the in-game screenshots that would settle what's left.

## Where things live

| Path | What it holds |
|---|---|
| `src/components/Radar.tsx` | Draws the radar |
| `src/components/RadarTuner.tsx` | The page: settings, map switcher, console line, import and share link |
| `src/data/radar-settings.json` | Setting names, labels, ranges and defaults |
| `src/data/maps.json` | Map sizes, floors, location names, and positions for spawns, bombsites, hostages, the bomb and example players |
| `src/lib/settings.ts` | HUD colours, console line and config parsing |
| `src/lib/maps.ts` | Teammate colours, and what the preview shows for players, the bomb and hostages |
| `public/radar/maps/` | Radar images |
| `public/radar/icons/` | The game's radar icons |
| `_ref/` | Optional local copy of CS2 files for reference. Ignored by git; don't commit Valve's files |

## Updating after a CS2 patch

Extract the radar files with [Source2Viewer-CLI](https://github.com/ValveResourceFormat/ValveResourceFormat):

```
Source2Viewer-CLI.exe -i "<CS2>\game\csgo\pak01_dir.vpk" -o extracted -d -f "panorama/images/overheadmaps/,resource/overviews/,panorama/layout/hud/hudradar,panorama/styles/hud/hudradar,panorama/styles/csgostyles"
```

Then compare with the project:

1. **Map images:** copy `extracted/panorama/images/overheadmaps/<map>_radar_psd.png` to `public/radar/maps/<map>.png`, and `<map>_lower_radar_psd.png` to `<map>_lower.png`.
2. **Spawns and bombsites:** update `src/data/maps.json` from the entities in `<CS2>\game\csgo\maps\<map>.vpk`. Spawns are the enabled `info_player_*` with priority 0, and bombsites are the centre of each `func_bomb_target` volume. Turn them into image positions with `pos_x`, `pos_y` and `scale` from `extracted/resource/overviews/<map>.txt`: `x = (X - pos_x) / (scale * 1024)`, `y = (pos_y - Y) / (scale * 1024)`. Don't use the spawn and bomb values in that file, they're for the loading screen.
3. **Sizes and colours:** check `hudradar.css` against `Radar.tsx`, and the `color-hud-*` and `color-player-*` values in `csgostyles.css` against `settings.ts` and `maps.ts`.

The zoom, centring and icon formulas come from `client.dll`, so they only need another look if the radar behaves differently in game.
