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
| Dynamic zoom | `0.95 × radius ÷ distance to the farthest visible icon`, between 0.25 and your zoom. Teammates, hostages, a visible bomb, pings, deaths and "?" marks count. Zooms out at once; waits 4s before zooming in, at up to 520 units/s | 0xed5f70 |
| Icon size | From `cl_radar_icon_scale_min` at zoom 0 to 1.25 at zoom 1, in a straight line | 0xec4e10 |
| Off-radar icons | Held at 98% of the radius. Players become arrows | 0xec4e10, 0xebeb00 |
| Bombsite letters | 12px at 40% opacity on the map, 18px at 70% on the rim. Not affected by icon size | `hudradar.vcss`, 0xebeb00 |
| Map Blends With Background | Switches the map between `additive` and `normal`, separately from blur | 0xeaf680 |
| Background opacity | `rgba(0, 0, 0, alpha)` | 0xeaf680 |
| Player icons | You and teammates: 11px circle in the player's colour, with an arrow showing where they face. Enemies: 13px red diamond, no arrow. Your own icon also has a view cone at 8% opacity | `hudradar.vcss`, `hudradar.vxml`, 0xec6690, 0xec8c40, 0xebf3e0 |
| Dead players | 19px cross in the player's colour, red for enemies. Doesn't turn, and stays a cross on the rim. Fades out over 4s | 0xec8c40, 0xed44a0, `hudradar.vcss` |
| Last seen | 9×15px "?" at 80% opacity where an enemy was last visible. On the rim it's the normal red arrow. Fades out over 6s | 0xec8c40, `hudradar.vcss` |
| Pings | Pulsing ring in the teammate's colour for 5s: 80px, or 50px with an arrow on the rim | 0xeaabc0, 0xeb1dc0, 0xec4e10, `hudradar.vcss` |
| Sound ring | Only for your own sounds. Its radius is how far the sound carries: 1100 units for running, landing and reloading, 2500 for most shots, 2800 for the AWP. Stays 0.5s for steps and 0.1s for other sounds, then fades over 0.3s | 0xeaade0, 0xc04720, 0xec4e10, `soundevents/*.vsndevts` |
| Sound too big for the radar | No ring. The border flashes white for 0.5s instead | 0xed5d30, `hudradar.vcss` |
| Location name | The name of the place you're standing in, in English, 22px in the HUD colour | 0xed0cb0, `env_cs_place` in `maps/<map>.vpk`, `csgo_english.txt` |
| Bomb | 16×12px. Carried: only Ts see it, in the carrier's colour. Dropped or planted: white for Ts, red for CTs, with a pulsing ring. Planted: the round border also pulses red. Not affected by icon size | 0xec81a0, 0xed0cb0, `hudradar.vcss` |
| Bomb above or below | A small marker when a bomb on the ground is more than 94 units above or below you | 0xec81a0 |
| Hostages | 13px green H that turns with the hostage. Green arrow on the rim. Gold glow while carried | 0xebee70, 0xec4e10, `hudradar.vcss` |
| Rescue zones | Green H, 21px, held on the rim like bombsites | 0xebeb00, `hudradar.vcss` |
| Hostage and rescue positions | Two of the possible hostage spawns, facing the way the map sets, and the centre of each rescue zone | `hostage_entity`, `info_hostage_spawn`, `func_hostage_rescue` in `maps/<map>.vpk` |
| Example players and bomb | Chosen for the preview, on ground you can walk on. The planted bomb is on A | nav mesh in `maps/<map>.vpk` |
| Floors | One radar image at a time, picked by your height. The switch is at -495 on Nuke, 11700 on Vertigo and -50 on Train. New floor fades in over 0.25s, old one fades out over 0.5s | `resource/overviews/<map>.txt`, `hudradar.vcss`, 0xebff00, 0xecf8d0 |
| Players on another floor | Drawn like everyone else. The game works out above/below but doesn't show it on player icons | 0xebf3e0, 0xec8c40 |
| Which floor each spot is on | Vertigo T spawn, and nearly all of Train including both spawns and bombsites, use the lower image | spawn entities and nav mesh in `maps/<map>.vpk` |
| Defaults and ranges | See `src/data/radar-settings.json` | setting registrations in `client.dll` |
| HUD colours | `color-hud-*`, `ct-color` | `csgostyles.vcss` |
| Teammate colours | Dots: `cl_teammate_color_1`–`5`. Rim with HUD colour 12: `color-player-*` | `client.dll`, `csgostyles.vcss` |
| Map images | Identical to the current patch for all 12 maps | `pak01_dir.vpk` |
| Bombsites | The centre of each bombsite volume, which is what the game sends to the radar | `func_bomb_target` in `maps/<map>.vpk`, server.dll 0xae54c5, 0xebb6c0 |
| Spawns | A real competitive spawn point near the middle of each spawn | `info_player_*` in `maps/<map>.vpk` |
| Mid-map spot | Chosen for the preview, on ground you can walk on | nav mesh in `maps/<map>.vpk` |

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
- **Which icon is on top when they overlap:** players over the bomb and bombsites, hostages over players. This follows the order the game creates them in.

## Not in the preview

- **Darker background:** the preview puts a 30% black layer over the background picture so the radar stands out. The see-through radar looks slightly darker than in the game because of it.
- **The location name's look:** the game draws it under the radar in the HUD colour. Here it's in grey under the preview.
- **Fading:** deaths, "?" marks, pings and sound rings stay on screen.
- **Other icons:** voice chat, defuse kits, decoys, and dead or last-seen hostages.
