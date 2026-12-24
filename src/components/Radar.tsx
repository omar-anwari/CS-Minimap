import type { CSSProperties } from "react";
import type { Point, RadarMap } from "@/lib/maps";
import type { Values } from "@/lib/settings";

export const ROUND_PX = 250;
export const SQUARE_PX = 290;

export const ZOOM_K = 2.4;

const MIN_ZOOM = 0.25;

const RIM = 0.98;

const ICON_SCALE_MAX = 1.25;

const SITE_ON_PX = 12;
const SITE_RIM_PX = 18;
const SITE_ASPECT = 24 / 38;
const RESCUE_PX = 21;
const RESCUE_ASPECT = 20 / 32;
const ENEMY_COLOR = "#ff1919";

const ADDITIVE_OPACITY = 0.7;

export const backgroundAlpha = (alpha: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, alpha)), 1 / 2.2);

export type RadarState = {
  player: { pos: Point; heading: number; color: string };
  teammates: { pos: Point; heading: number; color: string; dead: boolean }[];
  enemies: { pos: Point; status: "spotted" | "last-seen" | "dead" }[];
  hostages: { pos: Point; heading: number; carried: boolean }[];
  bomb: {
    pos: Point;
    status: "carried" | "dropped" | "planted";
    color: string;
    level: "above" | "below" | null;
  } | null;
  ping: { pos: Point; color: string } | null;
  soundUnits: number;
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
  const visible: { pos: Point }[] = [...state.teammates, ...state.enemies, ...state.hostages];
  if (state.bomb) visible.push(state.bomb);
  if (state.ping) visible.push(state.ping);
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
  lowerFloor: boolean;
  pxScale?: number;
  rimColor: string;
};

export function Radar({ map, values, scoreboard, zoom, state, lowerFloor, pxScale = 1, rimColor }: Props) {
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

  const rescue = map.rescue.map(place);
  const bomb = state.bomb && { ...state.bomb, at: place(state.bomb.pos) };
  const planted = bomb?.status === "planted";

  const you = place(pos);

  const people = [
    ...state.enemies.map((e) => ({
      kind: "enemy" as const,
      status: e.status,
      color: ENEMY_COLOR,
      turn: 0,
      at: place(e.pos),
    })),
    ...state.teammates.map((t) => ({
      kind: "mate" as const,
      status: t.dead ? ("dead" as const) : ("spotted" as const),
      color: t.color,
      turn: t.heading + rotation,
      at: place(t.pos),
    })),
    { kind: "you" as const, status: "spotted" as const, color, turn: heading + rotation, at: you },
  ];
  const hostages = state.hostages.map((h) => ({ ...h, turn: h.heading + rotation, at: place(h.pos) }));

  const ping = state.ping && { ...state.ping, at: place(state.ping.pos) };

  const soundPx = (state.soundUnits / map.size) * imgPx;
  const offsetX = Math.abs(pos.x - center.x) * imgPx;
  const offsetY = Math.abs(pos.y - center.y) * imgPx;
  const farEdge = square ? Math.hypot(offsetX + radius, offsetY + radius) : Math.hypot(offsetX, offsetY) + radius;
  const soundFills = soundPx >= farEdge * RIM;

  const floors = map.floors
    ? [
        { src: map.image, shown: !lowerFloor },
        { src: map.floors.lowerImage, shown: lowerFloor },
      ]
    : [{ src: map.image, shown: true }];

  return (
    <div className="radar-wrap" style={{ width: d, height: d }}>
      <div
        className="radar"
        data-square={square || undefined}
        style={{ width: d, height: d }}
        role="img"
        aria-label={`${map.name} radar preview, ${square ? "square" : "round"}, zoom ${zoom.toFixed(2)}${map.floors ? `, ${lowerFloor ? "lower" : "upper"} floor` : ""}`}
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
          {floors.map((f) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f.src} src={f.src} alt="" draggable={false} className="radar-map-img" data-hidden={!f.shown || undefined} />
          ))}
        </div>
        {soundPx > 0 && !soundFills && (
          <span
            className="radar-sound"
            style={{
              left: you.left,
              top: you.top,
              width: soundPx * 2,
              height: soundPx * 2,
              borderColor: `color-mix(in srgb, ${rimColor} 25%, transparent)`,
            }}
          />
        )}
        <div className="radar-border" style={{ borderColor: rimColor }} />
        {soundFills && <div className="radar-border radar-border-loud" />}
        {planted && !square && <div className="radar-border radar-border-planted" />}
      </div>
      {rescue.map((r, i) => (
        <span
          key={i}
          className="radar-rescue"
          style={{
            left: r.left - 8 * hud,
            top: r.top - 12 * hud,
            width: RESCUE_PX * RESCUE_ASPECT * hud,
            height: RESCUE_PX * hud,
          }}
        />
      ))}
      {bomb && bomb.status !== "carried" && (
        <span
          className="radar-ring"
          data-status={bomb.status}
          style={{ left: bomb.at.left, top: bomb.at.top, transform: `scale(${hud})` }}
        >
          <span />
        </span>
      )}
      {bomb && (
        <span
          className="radar-icon"
          data-kind="bomb"
          data-status={bomb.status}
          style={{
            left: bomb.at.left,
            top: bomb.at.top,
            transform: `scale(${hud})`,
            ["--wash" as string]: bomb.color,
          }}
        >
          {bomb.level && <span className="radar-bomb-level" data-level={bomb.level} />}
          <span className="radar-bomb">
            <span />
          </span>
        </span>
      )}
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
      {people.map(({ kind, status, color: c, turn, at }, i) => (
        <span
          key={i}
          className="radar-icon"
          data-kind={kind}
          data-status={status}
          style={{
            left: at.left,
            top: at.top,
            transform: `scale(${iconPx}) rotate(${status === "dead" ? 0 : at.off ? at.angle : turn}deg)`,
            ["--wash" as string]: c,
          }}
        >
          {status === "dead" ? (
            <span className="radar-dead" />
          ) : at.off ? (
            <span className="radar-offmap" />
          ) : status === "last-seen" ? (
            <span className="radar-last-seen" />
          ) : (
            <>
              {kind === "you" && <span className="radar-view" />}
              <span className={kind === "enemy" ? "radar-enemy" : "radar-player"}>
                <span />
              </span>
              {kind !== "enemy" && <span className="radar-direction" />}
            </>
          )}
        </span>
      ))}
      {hostages.map(({ carried, turn, at }, i) => (
        <span
          key={i}
          className="radar-icon"
          data-kind="hostage"
          style={{
            left: at.left,
            top: at.top,
            transform: `scale(${iconPx}) rotate(${at.off ? at.angle : turn}deg)`,
          }}
        >
          {carried && !at.off && <span className="radar-hostage-carried" />}
          <span className={at.off ? "radar-hostage-offmap" : "radar-hostage"} />
        </span>
      ))}
      {ping && (
        <span
          className="radar-ring"
          data-status={ping.at.off ? "ping-off" : "ping"}
          style={{
            left: ping.at.left,
            top: ping.at.top,
            transform: `scale(${iconPx}) rotate(${ping.at.off ? ping.at.angle : 0}deg)`,
            ["--wash" as string]: ping.color,
          }}
        >
          <span>{ping.at.off && <span className="radar-ping-arrow" />}</span>
        </span>
      )}
    </div>
  );
}

function mask(url: string): CSSProperties {
  const image = `url(${url})`;
  return { maskImage: image, WebkitMaskImage: image };
}
