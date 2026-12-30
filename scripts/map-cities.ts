// bun run map-cities: writes public/map-cities.json, where the cities on /map are. Run scripts/make-map.sh first, it takes
// the lists out of the games. A game without a new list keeps its old cities.
import { join } from "node:path";
import { SITE_DIR, config } from "../src/config.ts";

const target = Bun.file(join(SITE_DIR, "public", "map-cities.json"));
const out: Record<string, [string, number, number][]> = await target.json();
for (const game of ["ats", "ets2"]) {
  const list = Bun.file(join(config.mapTilesDir, `${game}-cities.json`));
  if (!(await list.exists())) continue;
  out[game] = ((await list.json()) as { name: string; x: number; y: number }[])
    .map((c): [string, number, number] => [c.name, Math.round(c.x), Math.round(c.y)])
    .sort((a, b) => a[0].localeCompare(b[0], "en"));
}
await Bun.write(target, JSON.stringify(out) + "\n");
console.log(`ats ${out.ats.length}, ets2 ${out.ets2.length} cities`);
