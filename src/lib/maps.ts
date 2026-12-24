import raw from "@/data/maps.json";

export type Point = { x: number; y: number };

export type RadarMap = {
  id: string;
  name: string;
  image: string;
  ct: Point;
  t: Point;
  bombA?: Point;
  bombB?: Point;
};

export const MAPS: RadarMap[] = raw.map((m) => ({
  id: m.id,
  name: m.name,
  image: m.image,
  ct: { x: m.CTSpawn_x, y: m.CTSpawn_y },
  t: { x: m.TSpawn_x, y: m.TSpawn_y },
  bombA: "bombA_x" in m ? { x: m.bombA_x as number, y: m.bombA_y as number } : undefined,
  bombB: "bombB_x" in m ? { x: m.bombB_x as number, y: m.bombB_y as number } : undefined,
}));

const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const mid = (a: Point, b: Point) => lerp(a, b, 0.5);

export type Spot = "route" | "t" | "ct";

export const SPOTS: { value: Spot; label: string }[] = [
  { value: "route", label: "Mid-map" },
  { value: "t", label: "T spawn" },
  { value: "ct", label: "CT spawn" },
];

export function standPoint(m: RadarMap, spot: Spot = "route"): Point {
  if (spot === "t") return m.t;
  if (spot === "ct") return m.ct;
  return lerp(m.ct, m.bombA ?? mid(m.ct, m.t), 0.45);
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

export function demoPlayers(m: RadarMap, self: TeamColor) {
  const a = m.bombA ?? lerp(m.ct, m.t, 0.35);
  const b = m.bombB ?? lerp(m.t, m.ct, 0.6);
  const others = TEAM_COLORS.filter((c) => c.value !== self).map((c) => c.hex);
  return {
    teammates: [
      { pos: lerp(m.ct, a, 0.7), color: others[0] },
      { pos: lerp(m.ct, a, 0.95), color: others[1] },
      { pos: lerp(m.ct, b, 0.85), color: others[2] },
      { pos: lerp(m.ct, mid(m.ct, m.t), 0.6), color: others[3] },
    ],
    enemies: [lerp(m.t, a, 0.55), lerp(m.t, b, 0.5), lerp(m.t, mid(m.ct, m.t), 0.7)],
  };
}
