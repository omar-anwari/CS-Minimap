import raw from "@/data/maps.json";

export type Point = { x: number; y: number };

export type Spot = "route" | "t" | "ct" | "other";

export type Floors = { lowerImage: string; lowerSpots: Spot[]; other: Point };

export type BombView = "none" | "carried" | "dropped" | "planted" | "planted-ct";
export type HostageView = "none" | "waiting" | "carried";
export type EnemyView = "spotted" | "last-seen" | "dead" | "none";
export type SoundView = "none" | "step" | "shot";

type BombSpot = Point & { z: number };

export type RadarMap = {
  id: string;
  name: string;
  image: string;
  floors?: Floors;
  ct: Point;
  t: Point;
  mid: Point;
  bombA?: Point;
  bombB?: Point;
  size: number;
  heights: Partial<Record<Spot, number>>;
  places: Partial<Record<Spot, string>>;
  ping: Point;
  mates: Point[];
  foes: Point[];
  bomb?: { dropped: BombSpot; planted: BombSpot };
  hostages: (Point & { heading: number })[];
  rescue: Point[];
};

const toPoints = (list: number[][]): Point[] => list.map(([x, y]) => ({ x, y }));

export const MAPS: RadarMap[] = raw.map((m) => ({
  id: m.id,
  name: m.name,
  image: m.image,
  floors: "floors" in m ? (m.floors as Floors) : undefined,
  ct: { x: m.CTSpawn_x, y: m.CTSpawn_y },
  t: { x: m.TSpawn_x, y: m.TSpawn_y },
  mid: { x: m.mid_x, y: m.mid_y },
  bombA: "bombA_x" in m ? { x: m.bombA_x as number, y: m.bombA_y as number } : undefined,
  bombB: "bombB_x" in m ? { x: m.bombB_x as number, y: m.bombB_y as number } : undefined,
  size: m.size,
  heights: m.heights,
  places: m.places,
  ping: { x: m.ping[0], y: m.ping[1] },
  mates: toPoints(m.mates),
  foes: toPoints(m.foes),
  bomb: "bomb" in m ? m.bomb : undefined,
  hostages: "hostages" in m ? (m.hostages as number[][]).map(([x, y, heading]) => ({ x, y, heading })) : [],
  rescue: "rescue" in m ? toPoints(m.rescue as number[][]) : [],
}));

const headingTo = (from: Point, to: Point) => (Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI;

const SPOTS: { value: Spot; label: string }[] = [
  { value: "route", label: "Mid-map" },
  { value: "t", label: "T spawn" },
  { value: "ct", label: "CT spawn" },
];

export function isLowerFloor(m: RadarMap, spot: Spot): boolean {
  return m.floors?.lowerSpots.includes(spot) ?? false;
}

export function spotsFor(m: RadarMap): { value: Spot; label: string }[] {
  if (!m.floors) return SPOTS;
  return [...SPOTS, { value: "other", label: isLowerFloor(m, "other") ? "Lower floor" : "Upper floor" }];
}

export function standPoint(m: RadarMap, spot: Spot = "route"): Point {
  if (spot === "other" && m.floors) return m.floors.other;
  if (spot === "t") return m.t;
  if (spot === "ct") return m.ct;
  return m.mid;
}

export const TEAM_COLORS = [
  { value: "yellow", label: "Yellow", hex: "#f1e441", hudHex: "#f8f62d" },
  { value: "purple", label: "Purple", hex: "#bd2c96", hudHex: "#c03699" },
  { value: "green", label: "Green", hex: "#009e80", hudHex: "#1da284" },
  { value: "blue", label: "Blue", hex: "#88cef5", hudHex: "#88cef5" },
  { value: "orange", label: "Orange", hex: "#e6802a", hudHex: "#ff9b25" },
] as const;

export type TeamColor = (typeof TEAM_COLORS)[number]["value"];

export const teamHex = (c: TeamColor) => TEAM_COLORS.find((t) => t.value === c)!.hex;
export const teamHudHex = (c: TeamColor) => TEAM_COLORS.find((t) => t.value === c)!.hudHex;

export function demoTeammates(m: RadarMap, self: TeamColor) {
  const others = TEAM_COLORS.filter((c) => c.value !== self).map((c) => c.hex);
  return m.mates.map((pos, i) => ({
    pos,
    heading: headingTo(pos, m.foes[i % m.foes.length]),
    color: others[i],
  }));
}

export function demoEnemies(m: RadarMap, view: EnemyView) {
  if (view === "none") return [];
  const spots = view === "last-seen" ? [m.ping, ...m.foes.slice(1)] : m.foes;
  return spots.map((pos) => ({ pos, status: view }));
}

export const SOUND_UNITS: Record<SoundView, number> = { none: 0, step: 1100, shot: 2500 };

const LEVEL_GAP = 94;

export function demoBomb(m: RadarMap, view: BombView, spot: Spot, carrier: { pos: Point; color: string }) {
  if (!m.bomb || view === "none") return null;
  if (view === "carried") return { status: "carried" as const, pos: carrier.pos, color: carrier.color, level: null };
  const at = view === "dropped" ? m.bomb.dropped : m.bomb.planted;
  const gap = at.z - (m.heights[spot] ?? at.z);
  return {
    status: view === "dropped" ? ("dropped" as const) : ("planted" as const),
    pos: { x: at.x, y: at.y },
    color: view === "planted-ct" ? "#ff0000" : "#ffffff",
    level: gap > LEVEL_GAP ? ("above" as const) : gap < -LEVEL_GAP ? ("below" as const) : null,
  };
}

export function demoHostages(m: RadarMap, view: HostageView, carrier: { pos: Point; heading: number }) {
  if (view === "none") return [];
  return m.hostages.map(({ x, y, heading }, i) =>
    view === "carried" && i === 0
      ? { pos: carrier.pos, heading: carrier.heading, carried: true }
      : { pos: { x, y }, heading, carried: false },
  );
}
