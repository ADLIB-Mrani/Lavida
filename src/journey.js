export const metrics = ["sleep", "energy", "stress"];
export const emotions = [
  "Joie",
  "Calme",
  "Fierté",
  "Gratitude",
  "Tristesse",
  "Peur",
  "Colère",
  "Solitude",
  "Frustration",
  "Espoir",
];
export function validateExtra(e) {
  return (
    ["next", "memory"].every(
      (k) => e[k] === undefined || typeof e[k] === "string",
    ) &&
    metrics.every(
      (k) =>
        e[k] == null ||
        (Number.isFinite(e[k]) &&
          (k === "sleep"
            ? e[k] >= 0 && e[k] <= 24
            : Number.isInteger(e[k]) && e[k] >= 1 && e[k] <= 5)),
    ) &&
    (e.status === undefined ||
      ["active", "stuck", "done"].includes(e.status)) &&
    (e.emotions === undefined ||
      (Array.isArray(e.emotions) &&
        e.emotions.every((s) => emotions.includes(s))))
  );
}
export function measures(rows) {
  return metrics.map((k) => {
    const data = rows.filter((e) => e[k] != null);
    const n = data.length;
    if (!n) return null;
    const avg = data.reduce((s, e) => s + e[k], 0) / n;
    const high = data.filter((e) => e[k] >= avg),
      low = data.filter((e) => e[k] < avg);
    const mean = (a) => a.reduce((s, e) => s + 1 + e.mood, 0) / a.length;
    return {
      k,
      avg,
      n,
      h: high.length,
      l: low.length,
      above: high.length >= 2 && low.length >= 2 ? mean(high) : null,
      below: high.length >= 2 && low.length >= 2 ? mean(low) : null,
    };
  });
}
const norm = (v) =>
  v.trim().toLocaleLowerCase("fr").replace(/\s+/gu, " ").normalize();
export function groups(rows, key) {
  const g = new Map();
  for (const e of rows)
    for (const v of new Set([e[key]].flat().filter(Boolean))) {
      const k = norm(v);
      if (!g.has(k)) g.set(k, { title: v, items: [] });
      g.get(k).items.push(e);
    }
  return [...g.values()]
    .map((g) => ({ ...g, last: g.items.at(-1) }))
    .sort((a, b) => b.last.date.localeCompare(a.last.date));
}
export function recurring(rows, k) {
  return groups(rows, k)
    .sort((a, b) => b.items.length - a.items.length)
    .slice(0, 5);
}
export function eventFile(date) {
  const stamp =
    new Date().toISOString().replaceAll(/[-:]/g, "").split(".")[0] + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lavida//FR",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@lavida-journal.onrender.com",
    "DTSTAMP:" + stamp,
    "DTSTART;VALUE=DATE:" + date.replaceAll("-", ""),
    "SUMMARY:Un moment pour moi",
    "CLASS:PRIVATE",
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
export function passages(text, max = 2100) {
  const arr = [];
  let s = text.trim();
  while (s.length > max) {
    let i = s.lastIndexOf("\n", max);
    if (i < max / 2) i = s.lastIndexOf(" ", max);
    if (i < max / 2) i = max;
    if (/[\uD800-\uDBFF]/.test(s[i - 1])) i--;
    arr.push(s.slice(0, i).trim());
    s = s.slice(i).trimStart();
  }
  if (s) arr.push(s);
  return arr;
}
