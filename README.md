# CS2 radar preview

Set up your CS2 radar without starting the game. Change a setting, see the radar update, then copy the console line into CS2.

The preview uses the formulas, sizes, colours and defaults from CS2's own files (patch 1.42.0.2, 16 Dec 2026). A few details are still estimates; see [Accuracy](#accuracy).

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000.

## What you can do

- Change every setting in the game's Radar menu, plus `cl_hud_color` and the console-only `cl_radar_icon_scale_min`.
- Preview on 12 maps, from mid-map or either spawn, facing any direction.
- See the radar with the scoreboard open, the alternate zoom key held, or enemies spotted.
- Copy one console line with all your settings, or only the ones that differ from CS2's defaults.
- Load your current settings by pasting lines from your config.
- Share a setup as a link.

Your settings are saved in your browser. **Reset** goes back to CS2's defaults.

## Accuracy

Zoom, centring, dynamic zoom, icon scaling, colours and defaults are read from the game files. Blur strength and the look of the blended map are estimates.

Not drawn yet: the lower floors of Nuke, Vertigo and Train, the game's own player icons, the bomb and hostages.

[CALIBRATION.md](CALIBRATION.md) lists the source of each value and the in-game screenshots that would settle what's left.

## Where things live

| Path | What it holds |
|---|---|
| `src/components/Radar.tsx` | Draws the radar |
| `src/components/RadarTuner.tsx` | The page: settings, map switcher, console line, import and share link |
| `src/data/radar-settings.json` | Setting names, labels, ranges and defaults |
| `src/data/maps.json` | Spawn and bombsite positions |
| `src/lib/settings.ts` | HUD colours, console line and config parsing |
| `src/lib/maps.ts` | Teammate colours and where the preview players stand |
| `public/radar/maps/` | Radar images |
| `public/radar/icons/` | Bombsite letters and the off-radar arrow |
| `_ref/` | Optional local copy of CS2 files for reference. Ignored by git; don't commit Valve's files |

## Updating after a CS2 patch

Extract the radar files with [Source2Viewer-CLI](https://github.com/ValveResourceFormat/ValveResourceFormat):

```
Source2Viewer-CLI.exe -i "<CS2>\game\csgo\pak01_dir.vpk" -o extracted -d -f "panorama/images/overheadmaps/,resource/overviews/,panorama/layout/hud/hudradar,panorama/styles/hud/hudradar,panorama/styles/csgostyles"
```

Then compare with the project:

1. **Map images:** copy `extracted/panorama/images/overheadmaps/<map>_radar_psd.png` to `public/radar/maps/<map>.png`.
2. **Spawns and bombsites:** update `src/data/maps.json` from `extracted/resource/overviews/<map>.txt`.
3. **Sizes and colours:** check `hudradar.css` against `Radar.tsx`, and the `color-hud-*` and `color-player-*` values in `csgostyles.css` against `settings.ts` and `maps.ts`.

The zoom, centring and icon formulas come from `client.dll`, so they only need another look if the radar behaves differently in game.
