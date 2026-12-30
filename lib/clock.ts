const DAY = 864e5;
/** Today's calendar date in Texas (Central), as UTC midnight. */
export function texasToday(now = new Date()) {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(now).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}
export function deadline(now = new Date()) {
  const today = texasToday(now);
  const left = Math.round((Date.UTC(2027, 1, 28) - today) / DAY);
  if (left >= 0) return { phase: "sep" as const, big: left === 0 ? "Today" : left === 1 ? "1 day left" : `${left} days left`,
    text: "Medicare members whose plan was not renewed can join another plan through February 28, 2027. After December 31, coverage starts the month after they apply." };
  const aep = Math.round((Date.UTC(2027, 9, 15) - today) / DAY);
  if (aep > 0) return { phase: "wait" as const, big: aep === 1 ? "1 day" : `${aep} days`, text: "until Medicare open enrollment begins on October 15, 2027." };
  return { phase: "open" as const, big: "Every season", text: "Porchlight helps clients prepare for open enrollment and stay supported after it." };
}
export const when = (d: Date | string) => new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
