import raw from "@/data/radar-settings.json";

export type BoolSetting = {
  cvar: string;
  label: string;
  type: "bool";
  default: number;
  help: string;
  previewNote?: string;
};

export type FloatSetting = {
  cvar: string;
  label: string;
  type: "float";
  min: number;
  max: number;
  default: number;
  help: string;
  previewNote?: string;
};

export type EnumSetting = {
  cvar: string;
  label: string;
  type: "enum";
  options: { value: number; label: string }[];
  default: number;
  help: string;
  previewNote?: string;
};

export type Setting = BoolSetting | FloatSetting | EnumSetting;

export const HUD_COLORS: { value: number; label: string; hex: string | "team" | "teammate" }[] = [
  { value: 0, label: "Team color", hex: "team" },
  { value: 1, label: "White", hex: "#e8e8e8" },
  { value: 2, label: "Bright white", hex: "#ffffff" },
  { value: 3, label: "Light blue", hex: "#96c8ff" },
  { value: 4, label: "Blue", hex: "#2478ff" },
  { value: 5, label: "Purple", hex: "#c864ff" },
  { value: 6, label: "Red", hex: "#ff2924" },
  { value: 7, label: "Orange", hex: "#ff7124" },
  { value: 8, label: "Yellow", hex: "#fff724" },
  { value: 9, label: "Green", hex: "#3eff24" },
  { value: 10, label: "Aqua", hex: "#70ffdb" },
  { value: 11, label: "Pink", hex: "#ff9ccd" },
  { value: 12, label: "Teammate color", hex: "teammate" },
];

const CT_BLUE = "#96c8fa";

export function hudColorHex(v: number, teammateHex: string): string {
  const c = HUD_COLORS.find((h) => h.value === v)?.hex ?? "team";
  if (c === "team") return CT_BLUE;
  if (c === "teammate") return teammateHex;
  return c;
}

export type Values = Record<string, number>;

const menu = raw.settingsMenu as Setting[];
const iconScale = raw.consoleOnly.find((s) => s.cvar === "cl_radar_icon_scale_min")!;
const hudColor = raw.hud[0];

export const SETTINGS: Setting[] = [
  ...menu,
  {
    cvar: iconScale.cvar,
    label: "Minimum icon size",
    type: "float",
    min: iconScale.min!,
    max: iconScale.max!,
    default: iconScale.default as number,
    help: iconScale.help,
    previewNote: (iconScale as { previewNote?: string }).previewNote,
  },
  {
    cvar: hudColor.cvar,
    label: hudColor.label,
    type: "enum",
    options: HUD_COLORS.map(({ value, label }) => ({ value, label })),
    default: hudColor.default,
    help: hudColor.help,
    previewNote: (hudColor as { previewNote?: string }).previewNote,
  },
];

export const BY_CVAR = Object.fromEntries(SETTINGS.map((s) => [s.cvar, s])) as Record<string, Setting>;

export const GROUPS: { title?: string; note?: string; cvars: string[] }[] = [
  {
    cvars: [
      "cl_radar_always_centered",
      "cl_radar_rotate",
      "cl_hud_radar_map_additive",
      "cl_hud_radar_blur_background",
      "cl_hud_radar_background_alpha",
      "cl_hud_radar_scale",
      "cl_radar_scale",
      "cl_radar_scale_alternate",
    ],
  },
  { cvars: ["cl_radar_square_with_scoreboard", "cl_radar_square_always", "cl_radar_scale_dynamic"] },
  {
    title: "HUD",
    note: "From CS2's HUD settings. Changes your whole HUD, including the radar's rim.",
    cvars: ["cl_hud_color"],
  },
  {
    title: "Console only",
    note: "Not in the CS2 menu. Only applies if you run the command.",
    cvars: ["cl_radar_icon_scale_min"],
  },
];

export const DEFAULTS: Values = Object.fromEntries(SETTINGS.map((s) => [s.cvar, s.default]));

export function clampToSetting(s: Setting, v: number): number {
  if (s.type === "bool") return v ? 1 : 0;
  if (s.type === "enum") {
    const r = Math.round(v);
    return s.options.some((o) => o.value === r) ? r : s.default;
  }
  return Math.min(s.max, Math.max(s.min, Math.round(v * 100) / 100));
}

export function formatValue(s: Setting, v: number): string {
  if (s.type === "bool") return String(v ? 1 : 0);
  if (s.type === "enum") return String(Math.round(v));
  return v.toFixed(2);
}

export function isChanged(values: Values, cvar: string): boolean {
  return Math.abs(values[cvar] - DEFAULTS[cvar]) > 1e-6;
}

const OPT_IN = new Set(["cl_hud_color"]);

export function toConsoleLine(values: Values, onlyChanged: boolean): string {
  return SETTINGS.filter((s) => {
    if (onlyChanged || OPT_IN.has(s.cvar)) return isChanged(values, s.cvar);
    return true;
  })
    .map((s) => `${s.cvar} ${formatValue(s, values[s.cvar])}`)
    .join("; ");
}

export function parseConfig(text: string): { values: Partial<Values>; count: number } {
  const values: Partial<Values> = {};
  let count = 0;
  const re = /"?\b(cl_[a-z_]+)"?\s+"?(-?\d*\.?\d+)"?/g;
  for (const m of text.matchAll(re)) {
    const s = BY_CVAR[m[1]];
    if (!s) continue;
    values[s.cvar] = clampToSetting(s, parseFloat(m[2]));
    count++;
  }
  return { values, count };
}
