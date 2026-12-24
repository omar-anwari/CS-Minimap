# Radar accuracy notes

Where each part of the preview comes from, and what still needs a screenshot. Checked against CS2 patch 1.42.0.2 (16 Dec 2026).

## Read from the game files

Addresses are offsets from the image base of that patch's `client.dll`. They move with every update; the strings and class names are the way to find them again.

| What | Value | Source |
|---|---|---|
| Radar size | 250px round, 290px square, × `cl_hud_radar_scale` | `hudradar.vcss`, `client.dll` 0xeb4ed0 |
| Map zoom | Radar image is drawn `2.4 × radar size × cl_radar_scale` wide. The map's own `scale` cancels out, so it is the same on every map | 0xeb4ed0, 0xed9210 |
| Radar Centers The Player = No | View centre = map centre + (player − map centre) × zoom | 0xebff00 |
| Square radar | Whole map, never rotates | 0xebff00 |
| Dynamic zoom | `0.95 × radius ÷ distance to the farthest visible icon`, between 0.25 and your zoom. Teammates count. Zooms out at once; waits 4s before zooming in, at up to 520 units/s | 0xed5f70 |
| Icon size | From `cl_radar_icon_scale_min` at zoom 0 to 1.25 at zoom 1, in a straight line | 0xec4e10 |
| Off-radar icons | Held at 98% of the radius. Players become arrows | 0xec4e10, 0xebeb00 |
| Bombsite letters | 12px at 40% opacity on the map, 18px at 70% on the rim. Not affected by icon size | `hudradar.vcss`, 0xebeb00 |
| Map Blends With Background | Switches the map between `additive` and `normal`, separately from blur | 0xeaf680 |
| Background opacity | `rgba(0, 0, 0, alpha)` | 0xeaf680 |
| Defaults and ranges | See `src/data/radar-settings.json` | setting registrations in `client.dll` |
| HUD colours | `color-hud-*`, `ct-color` | `csgostyles.vcss` |
| Teammate colours | Dots: `cl_teammate_color_1`–`5`. Rim with HUD colour 12: `color-player-*` | `client.dll`, `csgostyles.vcss` |
| Map images, spawns, bombsites | Identical to the current patch for all 12 maps | `pak01_dir.vpk` |

These agree with the earlier in-game measurements: 0.586 px per image px (measured ~0.59), and the T spawn shift with centring off.

## Worked out, worth one screenshot each

Use a private server (`map de_dust2`, then `sv_cheats 1; bot_kick; mp_warmup_end`) at 1920×1080.

1. **Background opacity.** The earlier "opacity 1" screenshot matches the game's formula at the 0.627 default, not at 1, so it was probably taken at the default. If that is right, the area behind the map is solid black here:
   ```
   cl_hud_radar_background_alpha 1; cl_hud_radar_blur_background 1
   ```
2. **Map blending with blur off.** The preview shows no difference between additive on and off when blur is off. That fits the earlier screenshot, but the code alone doesn't settle it:
   ```
   cl_hud_radar_blur_background 0; cl_hud_radar_background_alpha 0.63
   cl_hud_radar_map_additive 0
   cl_hud_radar_map_additive 1
   ```

## Still estimates

- **Blur strength:** `blur(10px)` at 1080p. The game uses `gaussian(2, 2, 2)`, which doesn't translate directly to a browser blur.
- **How washed-out the additive map looks:** drawn at 70% opacity.

## Not in the preview

- **Lower floors** on Nuke, Vertigo and Train. The game swaps to `<map>_lower_radar` by height.
- **Game icon art** for players on the radar. They are plain dots at the game's sizes and colours.
- **The location label** under the radar, the bomb, hostages, sound rings and view cone.
