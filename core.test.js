import test from "node:test";
import assert from "node:assert/strict";
import { derive, openVault, seal, patterns, day, at, esc } from "./src/core.js";
test("round trip, randomized IV, password rejection and authenticated data", async () => {
  const secret = await derive("test_un_mot_de_passe");
  const entries = {
    "2026-02-14": {
      story: "مرحبا <script>",
      mood: 2,
      feel: "",
      goal: "",
      strength: "",
      block: "",
      tags: ["Amis"],
    },
  };
  const v = await seal(entries, secret);
  assert.ok(!v.includes("script"));
  assert.notEqual(await seal(entries, secret), v);
  assert.deepEqual(
    (await openVault(v, "test_un_mot_de_passe")).entries,
    entries,
  );
  await assert.rejects(openVault(v, "incorrect"));
  const m = JSON.parse(v);
  m.data = (m.data[0] === "x" ? "y" : "x") + m.data.slice(1);
  await assert.rejects(openVault(JSON.stringify(m), "test_un_mot_de_passe"));
});
test("observations require two examples in both groups", () => {
  const rows = [
    { mood: 0, tags: ["Études"] },
    { mood: 1, tags: ["Études"] },
    { mood: 3, tags: ["Amis"] },
    { mood: 4, tags: ["Amis"] },
  ];
  assert.equal(patterns(rows.slice(1)).high, undefined);
  const result = patterns(rows);
  assert.equal(result.avg, 3);
  assert.equal(result.high.tag, "Amis");
  assert.equal(result.low.diff, -3);
});
test("dates and escaping", () => {
  assert.equal(day(at("2024-02-29")), "2024-02-29");
  assert.equal(esc("</textarea>"), "&lt;/textarea&gt;");
});
