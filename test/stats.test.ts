import { expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Stats } from "../src/stats.ts";

const hex = (n: number, size = 32) => n.toString(16).padStart(size, "0");
const body = (n: number, over: object = {}) => JSON.stringify({ id: hex(n), game: "ats", ...over });
const job = (n: number, km = 100) => ({ id: hex(n, 16), km });
const setup = (file = ":memory:") => {
  const clock = { now: 1e12 };
  return { clock, stats: new Stats(file, () => clock.now) };
};

test("players count once, until they leave or go quiet", () => {
  const { stats, clock } = setup();
  for (const n of [1, 1, 2]) expect(stats.take("a", body(n))).toBe(200);
  expect(stats.totals().players).toBe(2);
  stats.take("a", body(1, { stop: true }));
  expect(stats.totals().players).toBe(1);
  clock.now += 151_000;
  expect(stats.totals().players).toBe(0);
});
test("jobs add up, and the same one twice counts once", () => {
  const { stats } = setup();
  stats.take("a", body(1, { jobs: [job(1, 300), job(2, 20)] }));
  expect(stats.take("a", body(1, { jobs: [job(1, 300), job(3, 5), job(3, 5)] }))).toBe(200);
  expect(stats.totals()).toEqual({ players: 1, jobs: 3, km: 325 });
});
test("the totals survive a restart, the players don't", () => {
  const file = join(mkdtempSync(join(tmpdir(), "ot-stats-")), "stats.sqlite");
  const first = setup(file);
  first.stats.take("a", body(1, { jobs: [job(1, 300)] }));
  first.clock.now += 40 * 86_400_000;  // another month
  first.stats.take("a", body(1, { game: "ets2", jobs: [job(2, 50)] }));
  expect(setup(file).stats.totals()).toEqual({ players: 0, jobs: 2, km: 350 });
});
test("bad requests are refused and count nothing", () => {
  const { stats } = setup();
  for (const bad of ["", "null", "5", "[]", body(1, { id: "x" }), body(1, { game: "gta" }), body(1, { jobs: {} }), body(1, { jobs: [null] }), body(1, { jobs: [job(1, -1)] }),
    body(1, { jobs: [job(1, 1e9)] }), body(1, { jobs: [job(1, 1.5)] }), body(1, { jobs: [{ id: "'; DROP", km: 1 }] }), body(1, { jobs: Array(21).fill(job(1)) })])
    expect(stats.take("a", bad)).toBe(400);
  expect(stats.totals()).toEqual({ players: 0, jobs: 0, km: 0 });
});
test("limits for one address, and it can go on an hour later", () => {
  const { stats, clock } = setup();
  for (let n = 1; n <= 12; n++) expect(stats.take("a", body(n))).toBe(200);
  expect(stats.take("a", body(13))).toBe(429);
  expect(stats.take("b", body(13))).toBe(200);
  for (let n = 1; n <= 40; n++) expect(stats.take("a", body(1, { jobs: [job(n)] }))).toBe(200);
  expect(stats.take("a", body(1, { jobs: [job(41)] }))).toBe(429);
  expect(stats.totals().jobs).toBe(40);
  clock.now += 3_600_001;
  expect(stats.take("a", body(1, { jobs: [job(41)] }))).toBe(200);
  expect(stats.totals().jobs).toBe(41);
});
