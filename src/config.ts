// Settings from the environment (Bun loads site/.env by itself when started from site/; see .env.example).
import { resolve } from "node:path";

export const SITE_DIR = resolve(import.meta.dir, "..");

const env = (k: string, def: string): string => (process.env[k] ?? "").trim() || def;

export interface Config {
  port: number;
  host: string;
  publicUrl: string;   // canonical origin, no trailing slash: every canonical, sitemap and JSON-LD URL is built from it
  postsDir: string;
  modelIconsDir: string;  // the pictures of /docs/models, not in the repo; missing = the page has none
  mapServersFile: string;  // which servers on /map are official, verified or blocked; missing = none
  mapTilesDir: string;  // the roads under /map (scripts/make-map.sh), not in the repo; missing = cities and players only
  statsFile: string;   // the finished jobs on the front page; made when missing
  dev: boolean;        // re-read posts on every request, no static caching
  sourceUrl: string;   // public repository; empty = say "published with the first public release" instead of linking
  communityUrl: string;
  clientUrl: string;   // the downloads site (web/), linked from /downloads; empty = no downloads page
  author: { name: string; url: string };
  trustProxy: string;
}

export const config: Config = {
  port: Number(env("PORT", "3680")),
  host: env("HOST", "0.0.0.0"),
  publicUrl: env("PUBLIC_URL", "https://opentruck.xyz").replace(/\/+$/, ""),
  postsDir: resolve(SITE_DIR, env("POSTS_DIR", "posts")),
  modelIconsDir: resolve(SITE_DIR, env("MODEL_ICONS_DIR", "model-icons")),
  mapServersFile: resolve(SITE_DIR, env("MAP_SERVERS_FILE", "map-servers.json")),
  mapTilesDir: resolve(SITE_DIR, env("MAP_TILES_DIR", "map-tiles")),
  statsFile: resolve(SITE_DIR, env("STATS_FILE", "stats.sqlite")),
  dev: /^(1|true|yes)$/i.test(env("DEV", "0")),
  sourceUrl: env("SOURCE_URL", ""),
  communityUrl: env("COMMUNITY_URL", "https://discord.gg/DreXjtKJt3"),
  clientUrl: env("CLIENT_URL", "https://client.opentruck.xyz"),
  author: { name: env("AUTHOR_NAME", "AirplaneGobrr"), url: env("AUTHOR_URL", "") },
  trustProxy: env("TRUST_PROXY", "loopback"),
};
