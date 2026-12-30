"use client";
import { useState } from "react";
const CHAT = [
  ["Plan is ending", "What would you like help with first?", "I got a letter saying my plan is ending.", "I am glad you told us. What is the name of the plan on your card or letter?", "Plan ending. Confirm the letter and call first."],
  ["New medication", "What medications do you take?", "Jardiance. I started it in the spring.", "What strength is on the label for Jardiance? It is fine if you are not sure.", "Jardiance added. Strength needed."],
  ["A plan question", "Which doctors do you see?", "Which plan would you pick for me?", "Good question. That is one for your agent, so I wrote it down for them.", "Client has a question for you."],
  ["Moving soon", "Is anything changing at home?", "We may move closer to our daughter in Tyler.", "Thank you. Is there anything you want to ask your agent?", "Possible move to Tyler. Ask about timing."]];
export function Sample() {
  const [i, set] = useState(0), c = CHAT[i];
  return <div className="two mid"><div>
    <h2>Your client shares. You walk in prepared.</h2>
    <p style={{ marginTop: 18 }}>Clients answer simple questions about their doctors, medications and pharmacy, at their own pace, under your agency's name. In English or Spanish. Try one.</p>
    <div className="row" style={{ marginTop: 24, gap: 10 }}>{CHAT.map((x, k) => <button key={x[0]} type="button" className={"btn ghost " + (k === i ? "on" : "")} aria-pressed={k === i} onClick={() => set(k)}>{x[0]}</button>)}</div></div>
    <div className="panel" aria-live="polite"><div className="row" style={{ justifyContent: "space-between" }}><strong>Your Agency</strong><span className="note">Sample conversation</span></div>
      <p className="bubble">{c[1]}</p><p className="bubble me">{c[2]}</p><p className="bubble">{c[3]}</p><div className="flag"><div className="note">Added to your prep sheet</div><strong>{c[4]}</strong></div></div></div>;
}
const F = [["book", "Medicare clients"], ["share", "Clients who finish, %"], ["mins", "Prep minutes saved per client"], ["wage", "Staff cost per hour, $"]] as const;
export function Calculator() {
  const [v, set] = useState({ book: "600", share: "30", mins: "25", wage: "35" });
  const x = (k: keyof typeof v) => Math.max(0, Number(v[k]) || 0), hours = (x("book") * Math.min(100, x("share")) / 100) * x("mins") / 60, n = (y: number) => Math.round(y).toLocaleString("en-US");
  return <div className="two mid"><div><h2>Give open enrollment some breathing room.</h2><p style={{ margin: "14px 0 24px", color: "var(--on2)" }}>Use your own numbers. The starting values are examples, not results.</p>
    <div className="fields">{F.map(([k, l]) => <div key={k}><label htmlFor={"c-" + k}>{l}</label><input id={"c-" + k} type="number" min="0" value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></div>)}</div></div>
    <div aria-live="polite"><div className="big" style={{ fontSize: "clamp(58px,8.5vw,108px)", color: "var(--sun)" }}>{n(hours)} hours</div><p style={{ marginTop: 12, fontSize: 21 }}>of prep back this season, worth ${n(hours * x("wage"))} in staff time.</p></div></div>;
}
