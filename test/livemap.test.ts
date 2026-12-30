import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LiveMap } from "../src/livemap.ts";

const token = (n: number) => n.toString(16).padStart(32, "0");
const player = { id: 1, name: "Bob", x: 10.4, z: -20, heading: 90, speed: 22.6, trailer: true };
const body = (over: object = {}) => JSON.stringify({ name: "Night haul", game: "ats", online: 3, max: 32, locked: false, players: [player], ...over });
const setup = () => {
  const file = join(mkdtempSync(join(tmpdir(), "ot-map-")), "marks.json");
  const clock = { now: 1e12 };
  return { file, clock, map: new LiveMap(file, () => clock.now) };
};

test("a server and its players show up for its game only", () => {
  const { map } = setup();
  expect(map.take(token(1), "1.1.1.1", body())).toBe(200);
  expect(map.list("ets2")).toEqual([]);
  const [s] = map.list("ats");
  expect(s).toMatchObject({ name: "Night haul", online: 3, max: 32, players: [{ name: "Bob", x: 10, z: -20, speed: 23 }] });
  expect(JSON.stringify(s)).not.toContain("1.1.1.1");
  expect(JSON.stringify(s)).not.toContain(token(1));
});
test("a private server is shown too", () => {
  const { map } = setup();
  map.take(token(1), "a", body({ locked: true }));
  expect(map.list("ats")[0].locked).toBe(true);
});
test("bad requests are refused", () => {
  const { map } = setup();
  expect(map.take(undefined, "a", body())).toBe(401);
  expect(map.take("xyz", "a", body())).toBe(401);
  for (const bad of ["", "null", "[", "[]", body({ game: "x" }), body({ max: "9" }), body({ online: 1e9 }), body({ players: null }), body({ players: Array(256).fill(player) })])
    expect(map.take(token(1), "a", bad)).toBe(400);
  expect(map.list("ats")).toEqual([]);
});
test("broken players are dropped and names are cleaned", () => {
  const { map } = setup();
  map.take(token(1), "a", body({ players: [null, 5, { ...player, x: "1" }, { ...player, name: "\u202e\n" }, { ...player, name: "a\u202eb\u0000" + "c".repeat(50) }] }));
  const { players } = map.list("ats")[0];
  expect(players.map((p) => p.name)).toEqual(["ab" + "c".repeat(30)]);
});
test("tags and the address", () => {
  const { map } = setup();
  const sent = (n: number, over: object) => { expect(map.take(token(n), String(n), body(over))).toBe(200); };
  sent(1, { name: "a", mode: "convoy", password: true, allowlist: false, traffic: true, plugins: 1, locked: true, address: "play.example.com:42870" });
  sent(2, { name: "b", locked: true, mode: "<b>", address: "" });
  sent(3, { name: "c", mode: "none" });
  const [a, b, c] = ["a", "b", "c"].map((n) => map.list("ats").find((s) => s.name === n)!);
  expect(a).toMatchObject({ tags: ["convoy", "password", "traffic"], address: "play.example.com:42870" });
  expect(b).toMatchObject({ tags: ["private"], address: "" });
  expect(c).toMatchObject({ tags: [], address: "" });
  for (const [i, address] of ["http://x.com", "a b", "x.com:", "x.com:0", "<b>", "-x.com", "x".repeat(101), 5, null].entries()) {
    sent(10 + i, { name: "bad", address });
    expect(map.list("ats").filter((s) => s.name === "bad").map((s) => s.address)).toEqual(Array(i + 1).fill(""));
  }
});
test("zones are kept, broken ones and older servers don't matter", () => {
  const { map } = setup();
  const zone = { name: "depot", x: -106203, z: -61456, r: 150, ghost: true };
  const bad = [null, 5, { ...zone, name: "<b>" }, { ...zone, name: "a".repeat(25) }, { ...zone, r: 5 }, { ...zone, r: 1e6 }, { ...zone, x: "1" }];
  expect(map.take(token(1), "a", body({ zones: [...bad, { ...zone, message: "secret" }, { ...zone, name: "yard", ghost: 1 }] }))).toBe(200);
  expect(map.list("ats")[0].zones).toEqual([zone, { ...zone, name: "yard", ghost: false }]);
  expect(map.take(token(2), "a", body({ zones: Array(300).fill(zone) }))).toBe(200);
  expect(map.list("ats").map((s) => s.zones.length).sort()).toEqual([2, 200]);
  for (const [i, zones] of [undefined, null, "x", {}].entries()) expect(map.take(token(3 + i), "b", body({ zones }))).toBe(200);
});
test("zones with corners", () => {
  const { map } = setup();
  const lot = { name: "lot", x: 50, z: -30, r: 58, ghost: false, corners: [0, 0, 100, 0, 100, -60] };
  const bad = ["x", [], [0, 0, 1, 1], [0, 0, 100, 0, 100], [0, 0, 100, 0, 100, "5"], [0, 0, 100, 0, 100, 1e9], Array(50).fill(1)];
  expect(map.take(token(1), "a", body({ zones: [...bad.map((corners) => ({ ...lot, corners })), lot] }))).toBe(200);
  expect(map.list("ats")[0].zones).toEqual([lot]);
});
test("limits: too often, too many from one address", () => {
  const { map, clock } = setup();
  map.take(token(1), "a", body());
  expect(map.take(token(1), "a", body())).toBe(429);
  clock.now += 5000;
  expect(map.take(token(1), "a", body())).toBe(200);
  for (let i = 2; i <= 10; i++) expect(map.take(token(i), "a", body())).toBe(200);
  expect(map.take(token(11), "a", body())).toBe(429);
  expect(map.take(token(11), "b", body())).toBe(200);
});
test("players, then the server, go when it stops sending", () => {
  const { map, clock } = setup();
  map.take(token(1), "a", body());
  clock.now += 21_000;
  expect(map.list("ats")[0].players).toEqual([]);
  clock.now += 60_000;
  expect(map.list("ats")).toEqual([]);
  map.take(token(1), "a", body());
  expect(map.take(token(1), "a", '{"stop":true}')).toBe(200);
  expect(map.list("ats")).toEqual([]);
});
test("the totals count both games and players who aren't shown", () => {
  const { map } = setup();
  expect(map.totals()).toEqual({ players: 0, servers: 0 });
  map.take(token(1), "a", body());
  map.take(token(2), "a", body({ game: "ets2", online: 4, players: [] }));
  expect(map.totals()).toEqual({ players: 7, servers: 2 });
});
test("official and blocked come from the file, without a restart", () => {
  const { map, file, clock } = setup();
  map.take(token(1), "a", body());
  const { id } = map.list("ats")[0];
  writeFileSync(file, JSON.stringify({ official: [id] }));
  expect(map.list("ats")[0].tag).toBe("official");
  Bun.sleepSync(20);
  writeFileSync(file, JSON.stringify({ blocked: [id] }));
  expect(map.list("ats")).toEqual([]);
  clock.now += 5000;
  expect(map.take(token(1), "a", body())).toBe(403);
});
