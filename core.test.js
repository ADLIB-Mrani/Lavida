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
import {
  groups,
  measures,
  passages,
  validateExtra,
  eventFile,
} from "./src/journey.js";
test("encrypted manuscript with v1 compatibility", async () => {
  const secret = await derive("test_password");
  const book = { title: "Mon histoire", by: "Nom", text: "Mon secret" };
  const v1 = await seal({}, secret);
  assert.equal((await openVault(v1, "test_password")).manuscript, null);
  const v2 = await seal({}, secret, book);
  assert.ok(!v2.includes("Mon secret"));
  assert.deepEqual((await openVault(v2, "test_password")).manuscript, book);
});
test("measurements ignore missing days and separate small samples", () => {
  const rows = [
    { sleep: 6, mood: 0 },
    { sleep: 6, mood: 1 },
    { sleep: 8, mood: 3 },
    { sleep: 8, mood: 4 },
    { mood: 0 },
  ];
  assert.deepEqual(measures(rows)[0], {
    k: "sleep",
    n: 4,
    avg: 7,
    h: 2,
    l: 2,
    above: 4.5,
    below: 1.5,
  });
  assert.equal(measures(rows.slice(1))[0].above, null);
  assert.equal(measures(rows)[1], null);
  assert.ok(validateExtra({ sleep: 0, stress: 5, energy: null }));
  assert.ok(!validateExtra({ sleep: 25 }));
  assert.ok(!validateExtra({ emotions: ["unknown"] }));
});
test("group goals by normalized name retaining the latest state", () => {
  const list = groups(
    [
      { date: "2020-04-04", goal: " Un rêve ", status: "active" },
      { date: "2021-10-10", goal: "un  RÊVE", status: "done" },
    ],
    "goal",
  );
  assert.equal(list.length, 1);
  assert.equal(list[0].last.status, "done");
});
test("calendar export is generic and prose splitting respects code points", () => {
  const text = eventFile("2026-12-24");
  assert.ok(text.includes("VALUE=DATE:20261224"));
  assert.ok(text.includes("SUMMARY:Un moment pour moi"));
  assert.deepEqual(passages("1234567🌙abcdef", 8), ["1234567", "🌙abcdef"]);
});
