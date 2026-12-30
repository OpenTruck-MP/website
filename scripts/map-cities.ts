// bun run map-cities: writes public/map-cities.json, where the cities on /map are. The spots come from the server repo's
// companies.txt (every company in a city, so the middle of them is the city). Needs ../server, or set SERVER_DIR.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { SITE_DIR } from "../src/config.ts";

const data = join(process.env.SERVER_DIR ?? join(SITE_DIR, "..", "server"), "data");
const out: Record<string, [string, number, number][]> = {};
for (const [game, file] of [["ats", "companies.txt"], ["ets2", "companies_ets2.txt"]]) {
  out[game] = [];
  if (!existsSync(join(data, file))) continue;
  const cities = new Map<string, { name: string; x: number; z: number; n: number }>();
  for (const line of (await Bun.file(join(data, file)).text()).split(/\r?\n/)) {
    const [kind, , id, x, , z, , ...name] = line.split(" ");
    if (kind !== "at") continue;
    const city = cities.get(id) ?? { name: name.join(" "), x: 0, z: 0, n: 0 };
    city.x += Number(x); city.z += Number(z); city.n++;
    cities.set(id, city);
  }
  out[game] = [...cities.values()].map((c): [string, number, number] => [c.name, Math.round(c.x / c.n), Math.round(c.z / c.n)]).sort((a, b) => a[0].localeCompare(b[0], "en"));
}
await Bun.write(join(SITE_DIR, "public", "map-cities.json"), JSON.stringify(out) + "\n");
console.log(`ats ${out.ats.length}, ets2 ${out.ets2.length} cities`);
