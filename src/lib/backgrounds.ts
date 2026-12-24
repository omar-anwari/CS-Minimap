export type Background = {
  id: string;
  label: string;
  src: string;
  kind: "photo" | "flat";
};

export const BACKGROUNDS: Background[] = [
  { id: "dust2_cat", label: "Dust II catwalk", src: "/radar_bg/dust2_cat.webp", kind: "photo" },
  { id: "dust", label: "Dust II street", src: "/radar_bg/dust.webp", kind: "photo" },
  { id: "mirage", label: "Mirage", src: "/radar_bg/mirage.webp", kind: "photo" },
  { id: "inferno", label: "Inferno", src: "/radar_bg/inferno.webp", kind: "photo" },
  { id: "nuke_b_site", label: "Nuke B site", src: "/radar_bg/nuke_b_site.webp", kind: "photo" },
  { id: "nuke", label: "Nuke outside", src: "/radar_bg/nuke.webp", kind: "photo" },
  { id: "ancient", label: "Ancient", src: "/radar_bg/ancient.webp", kind: "photo" },
  { id: "anubis", label: "Anubis", src: "/radar_bg/anubis.webp", kind: "photo" },
  { id: "overpass", label: "Overpass", src: "/radar_bg/overpass.webp", kind: "photo" },
  { id: "cache", label: "Cache", src: "/radar_bg/cache.webp", kind: "photo" },
  { id: "train", label: "Train", src: "/radar_bg/train.webp", kind: "photo" },
  { id: "vertigo", label: "Vertigo", src: "/radar_bg/vertigo.webp", kind: "photo" },
  { id: "office", label: "Office", src: "/radar_bg/office.webp", kind: "photo" },
  { id: "italy", label: "Italy", src: "/radar_bg/italy.webp", kind: "photo" },
  { id: "dark", label: "Dark", src: "/radar_bg/dark.svg", kind: "flat" },
  { id: "light", label: "Light", src: "/radar_bg/light.svg", kind: "flat" },
];

const FOR_MAP: Record<string, string> = {
  de_dust2: "dust2_cat",
  de_mirage: "mirage",
  de_inferno: "inferno",
  de_nuke: "nuke_b_site",
  de_ancient: "ancient",
  de_anubis: "anubis",
  de_overpass: "overpass",
  de_cache: "cache",
  de_train: "train",
  de_vertigo: "vertigo",
  cs_office: "office",
  cs_italy: "italy",
};

export const MATCH_MAP = "match";

export function resolveBackground(choice: string, mapId: string): Background {
  const id = choice === MATCH_MAP ? (FOR_MAP[mapId] ?? "dark") : choice;
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS.find((b) => b.id === "dark")!;
}
