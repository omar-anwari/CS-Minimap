import type { CSSProperties } from "react";
import type { Point, RadarMap } from "@/lib/maps";
import type { Values } from "@/lib/settings";

export const ROUND_PX = 250;
export const SQUARE_PX = 290;

export const ZOOM_K = 2.4;

const MIN_ZOOM = 0.25;

const RIM = 0.98;

const ICON_SCALE_MAX = 1.25;

const DOT_PX = 11;
const ENEMY_PX = 13;
const OFFMAP_PX = 22;
const SITE_ON_PX = 12;
const SITE_RIM_PX = 18;
const SITE_ASPECT = 24 / 38;

const ADDITIVE_OPACITY = 0.7;

export const backgroundAlpha = (alpha: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, alpha)), 1 / 2.2);

export type RadarState = {
  player: { pos: Point; heading: number; color: string };
  teammates: { pos: Point; color: string }[];
  enemies: { pos: Point; spotted: boolean }[];
};

export function isSquare(values: Values, scoreboard: boolean) {
  return values.cl_radar_square_always === 1 || (values.cl_radar_square_with_scoreboard === 1 && scoreboard);
}

export function radarDiameter(values: Values, scoreboard: boolean) {
  return (isSquare(values, scoreboard) ? SQUARE_PX : ROUND_PX) * values.cl_hud_radar_scale;
}

export function targetZoom(values: Values, altZoom: boolean, state: RadarState): number {
  const user = altZoom ? values.cl_radar_scale_alternate : values.cl_radar_scale;
  if (values.cl_radar_scale_dynamic !== 1) return user;
  const p = state.player.pos;
  const visible = [...state.teammates, ...state.enemies.filter((e) => e.spotted)];
  const far = Math.max(0, ...visible.map((v) => Math.hypot(v.pos.x - p.x, v.pos.y - p.y)));
  if (far === 0) return user;
  return Math.min(user, Math.max(MIN_ZOOM, (0.95 * 0.5) / (ZOOM_K * far)));
}

export function viewCenter(pos: Point, zoom: number, alwaysCentered: boolean): Point {
  if (alwaysCentered) return pos;
  return { x: 0.5 + (pos.x - 0.5) * zoom, y: 0.5 + (pos.y - 0.5) * zoom };
}

export function iconScaleFor(minScale: number, zoom: number): number {
  return minScale + (ICON_SCALE_MAX - minScale) * Math.min(1, Math.max(0, zoom));
}

type Props = {
  map: RadarMap;
  values: Values;
  scoreboard: boolean;
  zoom: number;
  state: RadarState;
  pxScale?: number;
  rimColor: string;
};

export function Radar({ map, values, scoreboard, zoom, state, pxScale = 1, rimColor }: Props) {
  const square = isSquare(values, scoreboard);
  const d = radarDiameter(values, scoreboard) * pxScale;
  const hud = values.cl_hud_radar_scale * pxScale;
  const blur = values.cl_hud_radar_blur_background === 1;
  const { pos, heading, color } = state.player;
  const radius = d / 2;

  const mapZoom = square ? 1 / ZOOM_K : zoom;
  const imgPx = d * ZOOM_K * mapZoom;
  const center = square ? { x: 0.5, y: 0.5 } : viewCenter(pos, zoom, values.cl_radar_always_centered === 1);
  const rotation = !square && values.cl_radar_rotate === 1 ? -heading : 0;

  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const place = (p: Point) => {
    const x = (p.x - center.x) * imgPx;
    const y = (p.y - center.y) * imgPx;
    const dx = x * cos - y * sin;
    const dy = x * sin + y * cos;
    const dist = Math.hypot(dx, dy);
    const off = !square && dist >= radius * RIM;
    const k = off ? (radius * RIM) / dist : 1;
    return { left: radius + dx * k, top: radius + dy * k, off, angle: (Math.atan2(dy, dx) * 180) / Math.PI + 90 };
  };

  const iconPx = iconScaleFor(values.cl_radar_icon_scale_min, mapZoom) * hud;
  const additive = blur && values.cl_hud_radar_map_additive === 1;

  const sites = (
    [
      ["a", map.bombA],
      ["b", map.bombB],
    ] as const
  ).flatMap(([letter, p]) => (p ? [{ letter, ...place(p) }] : []));

  const dots = [
    ...state.teammates.map((t) => ({ pos: t.pos, color: t.color, size: DOT_PX })),
    ...state.enemies.filter((e) => e.spotted).map((e) => ({ pos: e.pos, color: "#ff1919", size: ENEMY_PX })),
  ].map((m) => ({ ...m, at: place(m.pos) }));

  const you = place(pos);

  return (
    <div className="radar-wrap" style={{ width: d, height: d }}>
      <div
        className="radar"
        data-square={square || undefined}
        style={{ width: d, height: d }}
        role="img"
        aria-label={`${map.name} radar preview, ${square ? "square" : "round"}, zoom ${zoom.toFixed(2)}`}
      >
        <div
          className="radar-bg"
          style={{
            backgroundColor: `rgba(0, 0, 0, ${backgroundAlpha(values.cl_hud_radar_background_alpha)})`,
            backdropFilter: blur ? `blur(${10 * hud}px)` : "none",
            WebkitBackdropFilter: blur ? `blur(${10 * hud}px)` : "none",
          }}
        />
        <div
          className="radar-map"
          style={{
            width: imgPx,
            height: imgPx,
            left: radius - center.x * imgPx,
            top: radius - center.y * imgPx,
            transformOrigin: `${center.x * imgPx}px ${center.y * imgPx}px`,
            transform: `rotate(${rotation}deg)`,
            mixBlendMode: additive ? "plus-lighter" : "normal",
            opacity: additive ? ADDITIVE_OPACITY : 1,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={map.image} alt="" draggable={false} className="radar-map-img" />
        </div>
        <div className="radar-border" style={{ borderColor: rimColor }} />
      </div>
      {sites.map((s) => {
        const h = (s.off ? SITE_RIM_PX : SITE_ON_PX) * hud;
        return (
          <span
            key={s.letter}
            className="radar-site"
            data-pinned={s.off || undefined}
            style={{ left: s.left - 4 * hud, top: s.top - 8 * hud, width: h * SITE_ASPECT, height: h }}
          >
            <span style={mask(`/radar/icons/bombsite-${s.letter}.png`)} />
          </span>
        );
      })}
      {dots.map(({ at, color: c, size }, i) =>
        at.off ? (
          <span
            key={i}
            className="radar-offmap"
            style={{
              left: at.left,
              top: at.top,
              width: OFFMAP_PX * iconPx,
              height: OFFMAP_PX * iconPx,
              background: c,
              transform: `translate(-50%, -50%) rotate(${at.angle}deg)`,
              ...mask("/radar/icons/offmap.svg"),
            }}
          />
        ) : (
          <span
            key={i}
            className="radar-dot"
            style={{ left: at.left, top: at.top, width: size * iconPx, height: size * iconPx, background: c }}
          />
        ),
      )}
      <span
        className="radar-you"
        style={{
          left: you.left,
          top: you.top,
          transform: `rotate(${heading + rotation}deg)`,
          ["--dot" as string]: `${DOT_PX * iconPx}px`,
          ["--self" as string]: color,
        }}
      >
        <span className="radar-arrow" />
        <span className="radar-dot radar-self" />
      </span>
    </div>
  );
}

function mask(url: string): CSSProperties {
  const image = `url(${url})`;
  return { maskImage: image, WebkitMaskImage: image };
}
