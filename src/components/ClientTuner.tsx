"use client";

import dynamic from "next/dynamic";

const RadarTuner = dynamic(() => import("@/components/RadarTuner"), {
  ssr: false,
  loading: () => <p style={{ padding: 24, color: "var(--muted)" }}>Loading the radar…</p>,
});

export default RadarTuner;
