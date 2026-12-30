"use client";
import { useState } from "react";
import { THEME_COOKIE, type Theme } from "@/lib/theme";
/** Shown only to the site owner. The choice is kept in this browser and changes nothing for anyone else. */
export default function ThemeSwitch({ start }: { start: Theme }) {
  const [now, setNow] = useState(start);
  const pick = (t: Theme) => {
    document.cookie = `${THEME_COOKIE}=${t}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.dataset.theme = t;
    document.querySelector<HTMLLinkElement>("link[rel=icon]")?.setAttribute("href", `/icon-${t}.svg`);
    setNow(t);
  };
  return <div className="look" role="group" aria-label="Site look"><span>Look, only you see this:</span>{(["green", "blue"] as const).map((t) => <button key={t} type="button" aria-pressed={now === t} onClick={() => pick(t)}>{t === "green" ? "Green" : "Blue"}</button>)}</div>;
}
