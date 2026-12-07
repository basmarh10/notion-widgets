import { test } from "node:test";
import assert from "node:assert/strict";
import { formatClock } from "../lib/time.js";
import { monthGrid } from "../lib/calendar.js";
import { createTimer, timerRemaining, pause, resume, reset, MODES } from "../lib/timer.js";

test("formatClock: minuit et quart passe en 12 AM", () => {
  assert.deepEqual(formatClock(new Date(2026, 10, 13, 0, 5)), {
    hh: "12", mm: "05", ampm: "AM", dayEn: "FRIDAY", dateFr: "vendredi 13 novembre 2026",
  });
});

test("formatClock: 23:59 donne 11 PM", () => {
  const c = formatClock(new Date(2026, 10, 13, 23, 59));
  assert.equal(c.hh, "11");
  assert.equal(c.mm, "59");
  assert.equal(c.ampm, "PM");
});

test("formatClock: midi donne 12 PM", () => {
  const c = formatClock(new Date(2026, 10, 13, 12, 0));
  assert.equal(c.hh, "12");
  assert.equal(c.ampm, "PM");
});

test("monthGrid: novembre 2026 commence lundi 26 octobre, 42 cases", () => {
  const g = monthGrid(2026, 10);
  assert.equal(g.length, 42);
  assert.deepEqual(g[0], { day: 26, inMonth: false, isToday: false });
  assert.equal(g.filter((d) => d.inMonth).length, 30);
});

test("monthGrid: février 2028 bissextile a 29 jours", () => {
  const g = monthGrid(2028, 1);
  assert.equal(g.filter((d) => d.inMonth).length, 29);
  assert.equal(g.length % 7, 0);
});

test("monthGrid: marque aujourd'hui", () => {
  const g = monthGrid(2026, 10, new Date(2026, 10, 13, 9));
  const t = g.filter((d) => d.isToday);
  assert.equal(t.length, 1);
  assert.equal(t[0].day, 13);
});

test("timer: arrive à zéro et ne passe pas en négatif après un saut", () => {
  assert.equal(timerRemaining(createTimer(60000, 0), 90000), 0);
});

test("timer: la pause fige le temps restant", () => {
  const s = pause(createTimer(60000, 0), 10000);
  assert.equal(timerRemaining(s, 500000), 50000);
});

test("timer: resume repart du temps figé", () => {
  const s = resume(pause(createTimer(60000, 0), 10000), 100000);
  assert.equal(timerRemaining(s, 120000), 30000);
});

test("timer: reset remet la durée complète, en pause", () => {
  const s = reset(createTimer(60000, 0));
  assert.equal(timerRemaining(s, 999999), 60000);
  assert.equal(s.running, false);
});

test("MODES en minutes", () => {
  assert.deepEqual(MODES, { pomodoro: 25, short: 5, long: 15 });
});

import { loopStep } from "../lib/timer.js";
import { fmt } from "../lib/timer-ui.js";

test("loopStep: 4 × (25 + 5) puis 15, puis recommence", () => {
  const seq = Array.from({ length: 9 }, (_, i) => loopStep(i));
  assert.deepEqual(seq, ["pomodoro", "short", "pomodoro", "short", "pomodoro", "short", "pomodoro", "long", "pomodoro"]);
});

test("fmt: arrondit à la seconde supérieure", () => {
  assert.equal(fmt(25 * 60000), "25:00");
  assert.equal(fmt(1), "00:01");
  assert.equal(fmt(0), "00:00");
});

import { catchUpLoop } from "../lib/timer.js";

test("catchUpLoop: rattrape les étapes écoulées pendant une suspension", () => {
  const M = 60000;
  const dur = (step) => ({ pomodoro: 25, short: 5, long: 15 })[step] * M;
  // Concentration finie à 25 min ; on se réveille à 65 min.
  // 25→30 pause, 30→55 concentration, 55→60 pause, 60→85 concentration.
  assert.deepEqual(catchUpLoop(0, 25 * M, 65 * M, dur), { index: 4, endAt: 85 * M });
});

test("catchUpLoop: sans retard, passe simplement à l'étape suivante", () => {
  const dur = () => 1000;
  assert.deepEqual(catchUpLoop(2, 5000, 5000, dur), { index: 3, endAt: 6000 });
});

import { makeController } from "../lib/timer-ui.js";

function fakeController(extra = {}) {
  globalThis.document ??= { title: "" };
  let t = 0;
  const ends = [];
  const ctl = makeController({
    display: { textContent: "" }, baseTitle: "T", now: () => t, schedule: () => 0, cancel: () => {},
    sound: () => {}, onEnd: () => ends.push(t), ...extra,
  });
  return { ctl, ends, set: (v) => { t = v; } };
}

test("controller: une pause après l'échéance déclenche quand même la fin", () => {
  const { ctl, ends, set } = fakeController();
  ctl.load(1000); ctl.start();
  set(2000); ctl.pause();
  assert.deepEqual(ends, [2000]);
});

test("controller: onEnd reçoit l'heure de fin prévue", () => {
  const got = [];
  const { ctl, set } = fakeController({ onEnd: (endAt) => got.push(endAt) });
  ctl.load(1000); ctl.start();
  set(5000); ctl.tick();
  assert.deepEqual(got, [1000]);
});

import { countByDay, dayKey } from "../lib/tasks.js";
import { fetchPages } from "../scripts/sync-notion.mjs";

test("countByDay: compte par jour, ignore sans échéance, garde la date d'un datetime", () => {
  const page = (start) => ({ properties: { "Échéance": { date: start ? { start } : null } } });
  assert.deepEqual(
    countByDay([page("2026-12-05"), page("2026-12-05T14:30:00.000+01:00"), page("2026-12-07"), page(null), {}]),
    { "2026-12-05": 2, "2026-12-07": 1 },
  );
});

test("dayKey: format AAAA-MM-JJ avec zéros", () => {
  assert.equal(dayKey(2026, 0, 3), "2026-01-03");
});

test("fetchPages: pagine et ne divulgue pas le token en cas d'erreur", async () => {
  const calls = [];
  const ok = (body) => ({ ok: true, json: async () => body });
  const fake = async (url, opts) => {
    calls.push(JSON.parse(opts.body).start_cursor);
    return calls.length === 1 ? ok({ results: [1], has_more: true, next_cursor: "c2" }) : ok({ results: [2], has_more: false });
  };
  assert.deepEqual(await fetchPages({ token: "t", dataSourceId: "x", fetchImpl: fake }), [1, 2]);
  assert.deepEqual(calls, [undefined, "c2"]);
  const bad = async () => ({ ok: false, status: 404, json: async () => ({ code: "object_not_found", message: "non partagée" }) });
  await assert.rejects(fetchPages({ token: "SECRET", dataSourceId: "x", fetchImpl: bad }), (e) => /404 object_not_found/.test(e.message) && !e.message.includes("SECRET"));
});

import { countDates } from "../lib/tasks.js";

test("countDates: compte par jour, ignore vide/null, garde la date d'un datetime", () => {
  assert.deepEqual(
    countDates(["2026-12-08", "2026-12-08T09:00:00.000+01:00", null, "", "2026-12-09"]),
    { "2026-12-08": 2, "2026-12-09": 1 },
  );
  assert.deepEqual(countDates([]), {});
});

import { writeDays } from "../scripts/write-days.mjs";
import { mkdtemp, readFile as readF } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL as toURL } from "node:url";

test("writeDays: écrit si absent, ne réécrit pas si les jours sont identiques", async () => {
  const out = toURL(join(await mkdtemp(join(tmpdir(), "nw-")), "data", "tasks.json"));
  const now = new Date("2026-12-07T12:00:00Z");
  assert.deepEqual(await writeDays({ "2026-12-08": 1 }, { out, now }), { changed: true });
  assert.deepEqual(JSON.parse(await readF(out, "utf8")), { updated: "2026-12-07T12:00:00.000Z", days: { "2026-12-08": 1 } });
  assert.deepEqual(await writeDays({ "2026-12-08": 1 }, { out, now: new Date() }), { changed: false });
  assert.equal(JSON.parse(await readF(out, "utf8")).updated, "2026-12-07T12:00:00.000Z");
});

test("writeDays: jours vides écrits sans erreur", async () => {
  const out = toURL(join(await mkdtemp(join(tmpdir(), "nw-")), "tasks.json"));
  assert.deepEqual(await writeDays({}, { out, now: new Date(0) }), { changed: true });
  assert.deepEqual(JSON.parse(await readF(out, "utf8")).days, {});
});

import { parseDates } from "../lib/tasks.js";

test("countDates: même résultat quel que soit l'ordre des dates", () => {
  assert.equal(
    JSON.stringify(countDates(["2026-12-09", "2026-12-08"])),
    JSON.stringify(countDates(["2026-12-08", "2026-12-09"])),
  );
});

test("parseDates: accepte un tableau de dates (ou vides), refuse le reste", () => {
  assert.deepEqual(parseDates('["2026-12-08","2026-12-08T09:00:00.000+01:00",null,""]'),
    ["2026-12-08", "2026-12-08T09:00:00.000+01:00", null, ""]);
  assert.throws(() => parseDates("pas du json"));
  assert.throws(() => parseDates("{}"), /tableau/);
  assert.throws(() => parseDates('[{"d":"2026-12-08"}]'), /date invalide/);
  assert.throws(() => parseDates('["Faire mon CV"]'), /date invalide/);
});

test("countDates: un datetime UTC est rattaché au jour de Paris", () => {
  assert.deepEqual(countDates(["2026-12-07T23:30:00.000Z", "2026-07-01T22:30:00.000Z"]), { "2026-07-02": 1, "2026-12-08": 1 });
});
