"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { BACKGROUNDS, MATCH_MAP, resolveBackground } from "@/lib/backgrounds";
import {
  MAPS,
  SOUND_UNITS,
  TEAM_COLORS,
  demoBomb,
  demoEnemies,
  demoHostages,
  demoTeammates,
  isLowerFloor,
  spotsFor,
  standPoint,
  teamHex,
  teamHudHex,
  type BombView,
  type EnemyView,
  type HostageView,
  type SoundView,
  type Spot,
  type TeamColor,
} from "@/lib/maps";
import { Radar, targetZoom, type RadarState } from "@/components/Radar";
import {
  BY_CVAR,
  HUD_COLORS,
  SETTINGS,
  hudColorHex,
  DEFAULTS,
  GROUPS,
  clampToSetting,
  formatValue,
  isChanged,
  parseConfig,
  toConsoleLine,
  type Setting,
  type Values,
} from "@/lib/settings";

const STORAGE_KEY = "cs2-radar-tuner:v1";

function load(): { values: Values; mapId?: string; background?: string } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    const values = { ...DEFAULTS };
    for (const [k, v] of Object.entries(saved.values ?? {})) {
      if (BY_CVAR[k] && typeof v === "number") values[k] = clampToSetting(BY_CVAR[k], v);
    }
    return { values, mapId: saved.mapId, background: saved.background };
  } catch {
    return null;
  }
}

function loadFromUrl(): { values: Values; mapId?: string } | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const values = { ...DEFAULTS };
    let found = 0;
    for (const [k, v] of params) {
      const s = BY_CVAR[k];
      const n = parseFloat(v);
      if (s && !Number.isNaN(n)) {
        values[k] = clampToSetting(s, n);
        found++;
      }
    }
    const mapId = params.get("map") ?? undefined;
    if (!found && !mapId) return null;
    return { values, mapId };
  } catch {
    return null;
  }
}

function shareUrl(values: Values, mapId: string): string {
  const params = new URLSearchParams({ map: mapId });
  for (const s of SETTINGS) {
    if (isChanged(values, s.cvar)) params.set(s.cvar, formatValue(s, values[s.cvar]));
  }
  return `${window.location.origin}${window.location.pathname}?${params}`;
}

function buildState(
  mapIndex: number,
  spot: Spot,
  facing: number,
  self: TeamColor,
  view: {
    enemies: EnemyView;
    teammateDied: boolean;
    bomb: BombView;
    hostages: HostageView;
    ping: boolean;
    sound: SoundView;
  },
): RadarState {
  const map = MAPS[mapIndex];
  const teammates = demoTeammates(map, self);
  return {
    player: { pos: standPoint(map, spot), heading: facing, color: teamHex(self) },
    teammates: teammates.map((t, i) => ({ ...t, dead: view.teammateDied && i === 1 })),
    enemies: demoEnemies(map, view.enemies),
    hostages: demoHostages(map, view.hostages, teammates[0]),
    bomb: demoBomb(map, view.bomb, spot, teammates[0]),
    ping: view.ping ? { pos: map.ping, color: teammates[0].color } : null,
    soundUnits: SOUND_UNITS[view.sound],
  };
}

const ENEMY_VIEWS: { value: EnemyView; label: string }[] = [
  { value: "spotted", label: "Spotted" },
  { value: "last-seen", label: "Last seen" },
  { value: "dead", label: "Just killed" },
  { value: "none", label: "Hidden" },
];

const SOUND_VIEWS: { value: SoundView; label: string }[] = [
  { value: "none", label: "None" },
  { value: "step", label: "Running" },
  { value: "shot", label: "Shooting" },
];

const BOMB_VIEWS: { value: BombView; label: string }[] = [
  { value: "carried", label: "Teammate has it" },
  { value: "dropped", label: "Dropped" },
  { value: "planted", label: "Planted (as T)" },
  { value: "planted-ct", label: "Planted (as CT)" },
  { value: "none", label: "Hidden" },
];

const HOSTAGE_VIEWS: { value: HostageView; label: string }[] = [
  { value: "waiting", label: "Waiting" },
  { value: "carried", label: "One being carried" },
  { value: "none", label: "Hidden" },
];

const NARROW_QUERY = "(max-width: 759px)";
const subscribeNarrow = (cb: () => void) => {
  const mq = window.matchMedia(NARROW_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const isNarrow = () => window.matchMedia(NARROW_QUERY).matches;

const sameValues = (a: Values, b: Values) => Object.keys(DEFAULTS).every((k) => Math.abs(a[k] - b[k]) < 1e-6);

export default function RadarTuner() {
  const [saved] = useState(() => {
    const local = load();
    const shared = loadFromUrl();
    return shared ? { ...local, ...shared } : local;
  });
  const [baseline, setBaseline] = useState<Values>(saved?.values ?? DEFAULTS);
  const [values, setValues] = useState<Values>(baseline);
  const [mapIndex, setMapIndex] = useState(() => Math.max(0, MAPS.findIndex((m) => m.id === saved?.mapId)));
  const [bgChoice, setBgChoice] = useState(() =>
    saved?.background && (saved.background === MATCH_MAP || BACKGROUNDS.some((b) => b.id === saved.background))
      ? saved.background
      : MATCH_MAP,
  );
  const [scoreboard, setScoreboard] = useState(false);
  const [altZoom, setAltZoom] = useState(false);
  const [spotChoice, setSpot] = useState<Spot>("route");
  const [facing, setFacing] = useState(60);
  const [selfColor, setSelfColor] = useState<TeamColor>("yellow");
  const [enemyView, setEnemyView] = useState<EnemyView>("spotted");
  const [teammateDied, setTeammateDied] = useState(false);
  const [ping, setPing] = useState(false);
  const [sound, setSound] = useState<SoundView>("none");
  const [bombView, setBombView] = useState<BombView>("carried");
  const [hostageView, setHostageView] = useState<HostageView>("waiting");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ values, mapId: MAPS[mapIndex].id, background: bgChoice }),
      );
    } catch {
    }
  }, [values, mapIndex, bgChoice]);

  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false);
  const pxScale = narrow ? 0.55 : 0.62;

  const map = MAPS[mapIndex];
  const spots = spotsFor(map);
  const spot = spots.some((s) => s.value === spotChoice) ? spotChoice : "route";

  const state = useMemo(
    () =>
      buildState(mapIndex, spot, facing, selfColor, {
        enemies: enemyView,
        teammateDied,
        bomb: bombView,
        hostages: hostageView,
        ping,
        sound,
      }),
    [mapIndex, spot, facing, selfColor, enemyView, teammateDied, bombView, hostageView, ping, sound],
  );
  const zoom = targetZoom(values, altZoom, state);

  const set = (s: Setting, v: number) => setValues((prev) => ({ ...prev, [s.cvar]: clampToSetting(s, v) }));
  const changedCount = Object.keys(DEFAULTS).filter((k) => isChanged(values, k)).length;
  const line = toConsoleLine(values, onlyChanged);
  const background = resolveBackground(bgChoice, map.id);
  const changeMap = (i: number) => {
    setMapIndex(i);
    setBgChoice(MATCH_MAP);
  };
  const step = (dir: number) => changeMap((mapIndex + dir + MAPS.length) % MAPS.length);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(line);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(values, map.id));
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1600);
    } catch {
      setLinkCopied(false);
    }
  };

  const runImport = () => {
    const { values: found, count } = parseConfig(importText);
    if (!count) {
      setImportMsg("No radar settings found. Paste lines like cl_radar_scale 0.4.");
      return;
    }
    const next = { ...values, ...(found as Values) };
    setValues(next);
    setBaseline(next);
    setImportMsg(`Loaded ${count} ${count === 1 ? "setting" : "settings"}.`);
  };

  const consolePanel = (
    <section className="panel panel-console" aria-labelledby="console-title">
      <h2 id="console-title" className="panel-title small">
        Console command
      </h2>
      <div className="console">
        <code>{line || "Nothing changed from the defaults."}</code>
      </div>
      <div className="console-actions">
        <label className="check">
          <input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} />
          Only settings changed from default ({changedCount})
        </label>
        <span className="console-buttons">
          <button type="button" className="btn" onClick={copyLink}>
            {linkCopied ? "Link copied" : "Copy link"}
          </button>
          <button type="button" className="btn btn-primary" onClick={copy} disabled={!line}>
            {copied ? "Copied" : "Copy"}
          </button>
        </span>
      </div>
      <details className="import">
        <summary>Load from your config</summary>
        <textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          rows={3}
          spellCheck={false}
          placeholder={"cl_radar_scale 0.4\ncl_radar_always_centered 0"}
          aria-label="Config lines to load"
        />
        <div className="console-actions">
          <span role="status" className="import-msg">
            {importMsg}
          </span>
          <button type="button" className="btn" onClick={runImport} disabled={!importText.trim()}>
            Load
          </button>
        </div>
      </details>
    </section>
  );

  return (
    <div className="screen">
      <nav className="tabs" aria-label="Sections">
        <span className="tab" aria-current="page">
          Radar
        </span>
        <a className="tab tab-link" href="https://tools.omaranwari.com">
          More CS tools
        </a>
      </nav>
      <main className="columns">
        <div className="col-left">
          <section className="panel preview" aria-label="Radar preview">
            <div className="stage">
              <div className="stage-bg" aria-hidden="true">
                {background.kind === "photo" ? (
                  <Image
                    key={background.id}
                    src={background.src}
                    alt=""
                    fill
                    loading="eager"
                    sizes="(max-width: 759px) 100vw, 380px"
                    className="stage-photo"
                  />
                ) : (
                  <div className="stage-flat" style={{ backgroundImage: `url(${background.src})` }} />
                )}
              </div>
              <button type="button" className="arrow" onClick={() => step(-1)} aria-label="Previous map">
                <Chevron dir="left" />
              </button>
              <div className="radar-holder">
                <Radar map={map} values={values} scoreboard={scoreboard} zoom={zoom} state={state}
                  lowerFloor={isLowerFloor(map, spot)}
                  pxScale={pxScale}
                  rimColor={hudColorHex(values.cl_hud_color, teamHudHex(selfColor))}
                />
              </div>
              <button type="button" className="arrow" onClick={() => step(1)} aria-label="Next map">
                <Chevron dir="right" />
              </button>
            </div>
          </section>
          <label className="map-name">
            <span className="sr-only">Map</span>
            <select value={mapIndex} onChange={(e) => changeMap(Number(e.target.value))}>
              {MAPS.map((m, i) => (
                <option key={m.id} value={i}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <p className="place-name">{map.places[spot]}</p>
          <div className="button-pair">
            <button
              type="button"
              className="btn"
              onClick={() => setValues(baseline)}
              disabled={sameValues(values, baseline)}
            >
              Undo changes
            </button>
            <button type="button" className="btn" onClick={() => setValues(DEFAULTS)} disabled={changedCount === 0}>
              Reset
            </button>
          </div>
          {!narrow && consolePanel}
        </div>
        <div className="col-right">
          <section className="panel panel-settings" aria-labelledby="radar-title">
            <h1 id="radar-title" className="panel-title">
              Radar
            </h1>
            {GROUPS.map((g, gi) => (
              <div key={gi} className="row-group">
                {g.title && <h2 className="group-title">{g.title}</h2>}
                {g.note && <p className="group-note">{g.note}</p>}
                {g.cvars.map((cvar) => {
                  const s = BY_CVAR[cvar];
                  const tip = `${s.cvar}\n${s.help}`;
                  if (s.type === "enum") {
                    return (
                      <DropdownRow
                        key={cvar}
                        label={s.label}
                        note={s.previewNote}
                        tip={tip}
                        value={values[cvar]}
                        options={HUD_COLORS.map(({ value, label }) => ({ value, label }))}
                        onChange={(v) => set(s, v)}
                        wide
                      />
                    );
                  }
                  return s.type === "bool" ? (
                    <DropdownRow
                      key={cvar}
                      label={s.label}
                      note={s.previewNote}
                      tip={tip}
                      value={values[cvar] ? 1 : 0}
                      onChange={(v) => set(s, v)}
                    />
                  ) : (
                    <SliderRow
                      key={cvar}
                      label={s.label}
                      note={s.previewNote}
                      tip={tip}
                      min={s.min}
                      max={s.max}
                      step={0.01}
                      value={values[cvar]}
                      format={(v) => formatValue(s, v)}
                      onChange={(v) => set(s, v)}
                    />
                  );
                })}
              </div>
            ))}
          </section>
          {narrow && consolePanel}
          <section className="panel panel-options" aria-labelledby="options-title">
            <h2 id="options-title" className="panel-title small">
              Preview
            </h2>
            <div className="option-rows">
              <DropdownRow label="Stand at" value={spot} options={spots} onChange={setSpot} wide />
              <SliderRow
                label="Player facing"
                min={0}
                max={359}
                step={1}
                value={facing}
                format={(v) => `${Math.round(v)}°`}
                onChange={setFacing}
                compact
              />
              <DropdownRow
                label="Your colour"
                value={selfColor}
                options={TEAM_COLORS.map((c) => ({ value: c.value as TeamColor, label: c.label }))}
                onChange={setSelfColor}
                wide
              />
              <DropdownRow
                label="Background"
                value={bgChoice}
                options={[
                  { value: MATCH_MAP, label: "Match map" },
                  ...BACKGROUNDS.map((b) => ({ value: b.id, label: b.label })),
                ]}
                onChange={setBgChoice}
                wide
              />
              <DropdownRow label="Scoreboard open" value={scoreboard ? 1 : 0} onChange={(v) => setScoreboard(v === 1)} />
              <DropdownRow label="Holding alternate zoom key" value={altZoom ? 1 : 0} onChange={(v) => setAltZoom(v === 1)} />
              <DropdownRow label="Enemies" value={enemyView} options={ENEMY_VIEWS} onChange={setEnemyView} wide />
              <DropdownRow label="Teammate just died" value={teammateDied ? 1 : 0} onChange={(v) => setTeammateDied(v === 1)} />
              <DropdownRow label="Teammate pings" value={ping ? 1 : 0} onChange={(v) => setPing(v === 1)} />
              <DropdownRow label="Your sound" value={sound} options={SOUND_VIEWS} onChange={setSound} wide />
              {map.bomb && <DropdownRow label="Bomb" value={bombView} options={BOMB_VIEWS} onChange={setBombView} wide />}
              {map.hostages.length > 0 && (
                <DropdownRow label="Hostages" value={hostageView} options={HOSTAGE_VIEWS} onChange={setHostageView} wide />
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="14" height="22" viewBox="0 0 14 22" aria-hidden="true">
      <path
        d={dir === "left" ? "M11 2 2 11l9 9" : "M3 2l9 9-9 9"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RowLabel({ label, note }: { label: string; note?: string }) {
  return (
    <span className="row-text">
      <span className="row-label">{label}</span>
      {note && <span className="row-note">{note}</span>}
    </span>
  );
}

const YES_NO = [
  { value: 1, label: "Yes" },
  { value: 0, label: "No" },
];

function DropdownRow<T extends string | number>({
  label,
  note,
  tip,
  value,
  options,
  onChange,
  wide,
}: {
  label: string;
  note?: string;
  tip?: string;
  value: T;
  options?: { value: T; label: string }[];
  onChange: (v: T) => void;
  wide?: boolean;
}) {
  const opts = (options ?? YES_NO) as { value: T; label: string }[];
  return (
    <label className="row" title={tip}>
      <RowLabel label={label} note={note} />
      <span className="dropdown" data-wide={wide || undefined}>
        <select
          value={String(value)}
          onChange={(e) => {
            const picked = opts.find((o) => String(o.value) === e.target.value);
            if (picked) onChange(picked.value);
          }}
        >
          {opts.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
        <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
          <path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </span>
    </label>
  );
}

function NumberBox({ value, label, onCommit }: { value: string; label: string; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) {
      const v = parseFloat(draft);
      if (!Number.isNaN(v)) onCommit(v);
    }
    setDraft(null);
  };
  return (
    <input
      type="text"
      inputMode="decimal"
      className="num"
      value={draft ?? value}
      onFocus={(e) => {
        setDraft(value);
        e.target.select();
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setDraft(null);
      }}
      aria-label={`${label} value`}
    />
  );
}

function SliderRow({
  label,
  note,
  tip,
  min,
  max,
  step,
  value,
  format,
  onChange,
  compact,
}: {
  label: string;
  note?: string;
  tip?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  compact?: boolean;
}) {
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className="row" title={tip}>
      <RowLabel label={label} note={note} />
      <span className="slider" data-compact={compact || undefined}>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          style={{ ["--fill" as string]: fill }}
          aria-label={label}
        />
        {compact ? (
          <span className="num num-static">{format(value)}</span>
        ) : (
          <NumberBox value={format(value)} label={label} onCommit={onChange} />
        )}
      </span>
    </div>
  );
}
