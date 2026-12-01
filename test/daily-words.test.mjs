import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const htmlPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "lexicon-v13.html");
const html = fs.readFileSync(htmlPath, "utf8");
const start = html.indexOf("/* DAILY_SELECT_START */");
const end = html.indexOf("/* DAILY_SELECT_END */");
assert.ok(start >= 0 && end > start, "daily selection markers missing");

const context = { CFG: { timeZone: "America/New_York", dailyStart: "2026-11-19" } };
vm.createContext(context);
vm.runInContext(
  html.slice(start, end) + `
globalThis.__daily = {
  getDailyWord, dayNum, addDays, hashDate, hashStr, mulberry32, dailyPerm,
  DAILY_POOL, DAILY_WORDS, DAILY_EXTRA, DAILY_START, DAILY_EXTRA_START
};
`,
  context
);
const api = context.__daily;

// Frozen copy of the pre-Dec-1 selector. It only sees DAILY_POOL / DAILY_WORDS.
function oldHashDate(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(31, h) + s.charCodeAt(i) | 0;
  return Math.abs(h);
}
function oldHashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function oldMulberry32(a) {
  return function() {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const oldPermCache = {};
function oldDailyPerm(cycle) {
  if (oldPermCache[cycle]) return oldPermCache[cycle];
  const words = api.DAILY_WORDS;
  const n = words.length, rnd = oldMulberry32(oldHashStr("lexicon-daily-v13:" + cycle));
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  if (cycle > 0) {
    const prevTail = new Set(oldDailyPerm(cycle - 1).slice(-120));
    for (let i = 0; i < 120; i++) if (prevTail.has(p[i])) {
      for (let j = 120 + Math.floor(rnd() * (n - 240)); ; j = (j + 1) % n) {
        if (j >= 120 && !prevTail.has(p[j])) {
          [p[i], p[j]] = [p[j], p[i]];
          break;
        }
      }
    }
  }
  return oldPermCache[cycle] = p;
}
function oldDailyWord(ds) {
  const DAILY_START = "2026-11-19";
  if (ds < DAILY_START) return api.DAILY_POOL[oldHashDate(ds) % api.DAILY_POOL.length];
  const n = api.dayNum(ds) - api.dayNum(DAILY_START), L = api.DAILY_WORDS.length;
  return api.DAILY_WORDS[oldDailyPerm(Math.floor(n / L))[n % L]];
}

const SNAPSHOT = {
  "2025-12-25": "abandon",
  "2026-01-01": "scandal",
  "2026-11-01": "radiant",
  "2026-11-15": "glacier",
  "2026-11-17": "impasse",
  "2026-11-18": "jangle",
  "2026-11-19": "harmony",
  "2026-11-24": "catch",
  "2026-11-29": "northern",
  "2026-11-30": "observe"
};

test("dates before 2026-12-01 match the old selector, including today", () => {
  for (const [ds, word] of Object.entries(SNAPSHOT)) {
    assert.equal(oldDailyWord(ds), word, "snapshot drift for " + ds);
    assert.equal(api.getDailyWord(ds), word, "new selector changed " + ds);
  }
  let cursor = "2026-10-01";
  while (cursor < "2026-12-01") {
    assert.equal(api.getDailyWord(cursor), oldDailyWord(cursor), cursor);
    cursor = api.addDays(cursor, 1);
  }
  assert.equal(api.getDailyWord("2026-11-30"), "observe");
});

test("from Dec 1 the repertoire adds uncommon words without reshuffling the common sequence", () => {
  const extra = new Set(api.DAILY_EXTRA);
  const common = new Set(api.DAILY_WORDS);
  assert.equal(api.DAILY_EXTRA_START, "2026-12-01");
  assert.equal(extra.size, api.DAILY_EXTRA.length);
  for (const w of api.DAILY_EXTRA) {
    assert.match(w, /^[a-z]{5,8}$/, w);
    assert.equal(common.has(w), false, w + " is already a common daily word");
  }
  const upcoming = [];
  for (let i = 0; i < 7; i++) {
    const ds = api.addDays("2026-12-01", i);
    const word = api.getDailyWord(ds);
    const n = api.dayNum(ds) - api.dayNum("2026-12-01");
    if (n % 3 === 0) {
      assert.equal(extra.has(word), true, ds + " should be an uncommon word");
      assert.notEqual(word, oldDailyWord(ds));
    } else {
      const commonOrdinal = n - Math.floor(n / 3) - 1;
      const mapped = api.addDays("2026-12-01", commonOrdinal);
      assert.equal(word, oldDailyWord(mapped), ds);
      assert.equal(common.has(word), true);
    }
    upcoming.push({ ds, word, uncommon: n % 3 === 0, length: word.length });
  }
  const seen = new Set(upcoming.map((x) => x.word));
  assert.equal(seen.size, 7);
  assert.equal(upcoming.some((x) => x.word === "observe"), false);
  console.log("NEXT7 " + upcoming.map((x) => `${x.ds} ${x.word}${x.uncommon ? " (new)" : ""}`).join(" | "));
});

test("uncommon and common streams keep going without throwing", () => {
  const far = api.getDailyWord("2028-06-01");
  assert.match(far, /^[a-z]{5,8}$/);
  const extraSeen = new Set();
  for (let k = 0; k < api.DAILY_EXTRA.length; k++) {
    const ds = api.addDays("2026-12-01", k * 3);
    const w = api.getDailyWord(ds);
    assert.equal(extraSeen.has(w), false, "repeat " + w);
    extraSeen.add(w);
  }
  assert.equal(extraSeen.size, api.DAILY_EXTRA.length);
});
