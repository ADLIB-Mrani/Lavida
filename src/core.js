import { validateExtra } from "./journey.js";
export const day = (d) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((x) => String(x).padStart(2, "0"))
    .join("-");
export const at = (s) => new Date(s + "T12:00:00");
export const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const tags = [
  "Famille",
  "Amis",
  "Travail",
  "Études",
  "Sport",
  "Sommeil",
  "Amour",
  "Nature",
  "Temps pour moi",
  "Santé",
  "Argent",
  "Créativité",
];
export const moods = ["Très mal", "Mal", "Bof", "Bien", "Très bien"];
export const fields = ["story", "feel", "goal", "strength", "block"];
export const bytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const b64 = (data) => {
  let s = "";
  for (let i = 0; i < data.length; i += 8192)
    s += String.fromCharCode(...data.slice(i, i + 8192));
  return btoa(s);
};
const raw = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
const encode = (s) => new TextEncoder().encode(s);
export async function derive(pass, salt = b64(bytes(16))) {
  const base = await crypto.subtle.importKey(
    "raw",
    encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: raw(salt), hash: "SHA-256", iterations: 600000 },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return { key, salt };
}
export async function seal(entries, { key, salt }, manuscript = null) {
  const iv = bytes(12);
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encode(JSON.stringify(manuscript ? { entries, manuscript } : entries)),
  );
  return JSON.stringify({
    v: manuscript ? 2 : 1,
    salt,
    iv: b64(iv),
    data: b64(new Uint8Array(data)),
  });
}
export async function openVault(json, password) {
  const { v, salt, iv, data } = JSON.parse(json);
  if (![1, 2].includes(v) || typeof salt !== "string") throw Error();
  const secret = await derive(password, salt);
  const payload = JSON.parse(
    new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: raw(iv) },
        secret.key,
        raw(data),
      ),
    ),
  );
  const entries = v === 2 ? payload.entries : payload;
  const manuscript = v === 2 ? payload.manuscript : null;
  if (
    !entries ||
    Array.isArray(entries) ||
    typeof entries !== "object" ||
    (v === 2 &&
      (!manuscript ||
        ["title", "by", "text"].some((k) => typeof manuscript[k] !== "string")))
  )
    throw Error();
  for (const [d, e] of Object.entries(entries)) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
      day(at(d)) !== d ||
      !Number.isInteger(e.mood) ||
      !moods[e.mood] ||
      !validateExtra(e) ||
      !Array.isArray(e.tags) ||
      e.tags.some((t) => !tags.includes(t)) ||
      fields.some((k) => typeof e[k] !== "string")
    )
      throw Error();
  }
  return { secret, entries, manuscript };
}
export function patterns(rows) {
  const mean = (arr) => arr.reduce((s, e) => s + e.mood + 1, 0) / arr.length;
  const stats = tags
    .map((tag) => {
      const yes = rows.filter((e) => e.tags.includes(tag)),
        no = rows.filter((e) => !e.tags.includes(tag));
      return {
        tag,
        n: yes.length,
        value: mean(yes),
        diff: yes.length >= 2 && no.length >= 2 ? mean(yes) - mean(no) : null,
      };
    })
    .filter((t) => t.n)
    .sort((a, b) => b.n - a.n);
  return {
    avg: mean(rows),
    stats,
    high: stats.filter((t) => t.diff >= 0.5).sort((a, b) => b.diff - a.diff)[0],
    low: stats.filter((t) => t.diff <= -0.5).sort((a, b) => a.diff - b.diff)[0],
  };
}
