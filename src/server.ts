// opentruck.xyz: the landing page and dev log (site/README.md). Builds live on client.opentruck.xyz (web/);
// /downloads links there, and is the only page here that says who can download. Run from site/: bun start (or bun run dev: drafts visible, posts re-read on refresh).
import express, { type ErrorRequestHandler, type Response } from "express";
import { engine } from "express-handlebars";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config, SITE_DIR } from "./config.ts";
import { helpers } from "./helpers.ts";
import { Docs } from "./docs.ts";
import { highlight } from "./highlight.ts";
import { LiveMap, MAX_BODY } from "./livemap.ts";
import { Models } from "./models.ts";
import { Names } from "./names.ts";
import { Posts } from "./posts.ts";
import { Seo } from "./seo.ts";
import { MAX_STATS_BODY, Stats } from "./stats.ts";
import { Team } from "./team.ts";
import { counts, faq, progress, PROGRESS_UPDATED, worksNow } from "./content.ts";
import { columns, COMPETITORS_CHECKED, matrix, ours, projects } from "./competitors.ts";

const posts = await new Posts(config.postsDir, config.dev).load();
const docs = await new Docs(join(SITE_DIR, "docs"), config.dev).load();
const models = await new Models(join(SITE_DIR, "data", "models.tsv"), config.modelIconsDir).load();
const names = await new Names(join(SITE_DIR, "data", "names.tsv")).load();
const team = await new Team(join(SITE_DIR, "team.json"), config.dev).load();
const livemap = new LiveMap(config.mapServersFile);
const stats = new Stats(config.statsFile);
const seo = new Seo(config);
const app = express();

app.disable("x-powered-by");
app.set("trust proxy", config.trustProxy);
app.engine("hbs", engine({ extname: ".hbs", defaultLayout: "main", helpers }));
app.set("view engine", "hbs");
app.set("views", join(SITE_DIR, "views"));
if (config.dev) app.disable("view cache");
// /static is cached for 7 days, so the stylesheet link carries a hash of the file: a deploy with new CSS gets a new URL.
const fileVersion = (name: string) => createHash("sha256").update(readFileSync(join(SITE_DIR, "public", name))).digest("hex").slice(0, 10);
app.locals.site = { cssVersion: fileVersion("style.css"), mapVersion: fileVersion("map.js"), url: config.publicUrl, sourceUrl: config.sourceUrl, communityUrl: config.communityUrl, clientUrl: config.clientUrl, author: config.author };

app.use((req, res, next) => {
  // The pages ship no JavaScript, except /map (it sets its own); JSON-LD blocks are data, which CSP does not execute.
  res.set({
    "Content-Security-Policy": "default-src 'self'; script-src 'none'; style-src 'self'; font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  });
  if (req.path !== "/health")
    res.on("finish", () => ((req.path === "/api/map" || req.path === "/api/stats") && res.statusCode < 400) || console.log(`${new Date().toISOString()} ${req.ip} ${req.method} ${req.originalUrl} ${res.statusCode}`));
  next();
});

// One URL per page: drop trailing slashes (and any query string clutter is covered by rel=canonical).
app.use((req, res, next) => {
  if (req.path.length > 1 && req.path.endsWith("/")) {
    const q = req.originalUrl.slice(req.path.length);
    return res.redirect(301, req.path.replace(/\/+$/, "") + q);
  }
  next();
});

app.use("/static", express.static(join(SITE_DIR, "public"), { maxAge: config.dev ? 0 : "7d" }));
app.use("/static/models", express.static(config.modelIconsDir, { maxAge: config.dev ? 0 : "7d" }));
// The fonts straight from the fontsource packages, so the woff2 files
// aren't copied into the repo; names stay stable across package updates.
for (const fam of ["libre-franklin", "overpass-mono"])
  app.use(`/static/fonts/${fam}`, express.static(join(SITE_DIR, "node_modules", "@fontsource-variable", fam, "files"), { maxAge: config.dev ? 0 : "30d", immutable: !config.dev }));
app.use("/static/maplibre", express.static(join(SITE_DIR, "node_modules", "maplibre-gl", "dist"), { maxAge: config.dev ? 0 : "1d" }));
app.use("/static/pmtiles", express.static(join(SITE_DIR, "node_modules", "pmtiles", "dist"), { maxAge: config.dev ? 0 : "1d" }));
// The browser reads small pieces of these files, so an old piece must never be mixed with a new file: it asks every time.
app.use("/static/map-tiles", express.static(config.mapTilesDir, { cacheControl: false, setHeaders: (res) => res.set("Cache-Control", "no-cache") }));
app.get("/favicon.ico", (_req, res) => res.redirect(301, "/static/img/favicon-32.png"));
app.get("/health", (_req, res) => res.type("text/plain").send("ok\n"));
// Short link to share (opentruck.xyz/discord). 302, not 301, so browsers don't cache it when the invite changes.
app.get("/discord", (_req, res, next) => (config.communityUrl ? res.redirect(302, config.communityUrl) : next()));
app.get("/download", (_req, res) => res.redirect(302, "/downloads"));

interface Meta { title: string; description: string; path: string; nav?: string; ogType?: string; ld?: object; noindex?: boolean; wide?: boolean; map?: boolean }
const page = (res: Response, view: string, meta: Meta, data: object = {}) =>
  res.render(view, { ...data, meta: { ...meta, canonical: seo.url(meta.path) }, [`nav_${meta.nav ?? ""}`]: true });

app.get("/", async (_req, res) => {
  const all = await posts.list();
  page(res, "home", {
    title: "opentruck: self-hosted multiplayer for American Truck Simulator",
    description: "opentruck is an open-source multiplayer mod for American Truck Simulator. You run the server and script it in Luau. Shared AI traffic is being tested.",
    path: "/",
    ld: seo.home(),
  }, { road: onTheRoad(), latest: all[0], earlier: all.slice(1, 6), faq, counts, progressUpdated: PROGRESS_UPDATED, worksNow: worksNow.slice(0, 8) });
});

app.get("/progress", (_req, res) => {
  page(res, "progress", {
    title: "opentruck progress: what works and what doesn't yet",
    description: "Every opentruck feature and whether it works in American Truck Simulator yet, with notes on how each was tested.",
    path: "/progress",
    nav: "progress",
    ld: seo.page("Progress", "/progress", "WebPage", { dateModified: PROGRESS_UPDATED }),
  }, { progress, counts, progressUpdated: PROGRESS_UPDATED });
});

app.get("/about", (_req, res) => {
  page(res, "about", {
    title: "About opentruck",
    description: "How opentruck hooks into American Truck Simulator, what the server does, what it's written in, and who makes it.",
    path: "/about",
    nav: "about",
    ld: seo.page("About opentruck", "/about", "AboutPage"),
  });
});

app.get("/privacy", (_req, res) => {
  page(res, "privacy", {
    title: "Privacy - opentruck",
    description: "What the opentruck mod uploads, what game servers and this website can see, and how to turn log uploads off.",
    path: "/privacy",
    ld: seo.page("Privacy", "/privacy"),
  });
});

app.get("/map", (_req, res) => {
  res.set("Content-Security-Policy", "default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  page(res, "map", {
    title: "Live map - opentruck",
    description: "Every opentruck server on one map, with the players who are driving on it right now.",
    path: "/map",
    nav: "map",
    wide: true,
    map: true,
    ld: seo.page("Live map", "/map"),
  });
});
app.get("/api/map", (req, res) => {
  res.set("Cache-Control", "public, max-age=2").json({ servers: livemap.list(req.query.game === "ets2" ? "ets2" : "ats") });
});
app.post("/api/map", express.text({ type: () => true, limit: MAX_BODY }), (req, res) => {
  res.sendStatus(livemap.take(req.get("X-OT-Token"), req.ip ?? "", typeof req.body === "string" ? req.body : ""));
});
const onMapError: ErrorRequestHandler = (err, _req, res, next) => (err.status >= 400 && err.status < 500 ? res.sendStatus(err.status) : next(err));
app.post("/api/stats", express.text({ type: () => true, limit: MAX_STATS_BODY }), (req, res) => {
  res.sendStatus(stats.take(req.ip ?? "", typeof req.body === "string" ? req.body : ""));
});
app.use(["/api/map", "/api/stats"], onMapError);

// The servers count everyone, the games themselves reach us from servers that aren't on the map. Added up, most people would be in
// there twice, so it's the bigger one.
const onTheRoad = () => {
  const map = livemap.totals(), sent = stats.totals(), n = (v: number) => v.toLocaleString("en-US");
  const players = Math.max(map.players, sent.players);
  return { show: players > 0 || sent.jobs > 0, players: n(players), jobs: n(sent.jobs), miles: n(Math.round(sent.km * 0.621371)), servers: n(map.servers) };
};

app.get("/downloads", (_req, res, next) => {
  if (!config.clientUrl) return next();
  page(res, "downloads", {
    title: "Download opentruck",
    description: "Where to get the opentruck client and server for American Truck Simulator. It's in public beta and open to everyone.",
    path: "/downloads",
    nav: "downloads",
    ld: seo.page("Downloads", "/downloads"),
  });
});

const SPEED_SAMPLE = highlight(`local ot = require("@opentruck")

ot.every(30, function()
    for _, p in ot.players() do
        if p.speed * 3.6 > 110 then
            p:send(\`Slow down, {p.name}!\`)
        end
    end
end)`);

app.get("/why", (_req, res) => {
  page(res, "why", {
    title: "Why opentruck? Your own ATS multiplayer server, your rules",
    description: "Why pick opentruck over TruckersMP, SCS Convoy or Open Road MP: you host the server, script it in Luau, and the code is GPL v3. Also why you might not want it yet.",
    path: "/why",
    nav: "why",
    ld: seo.page("Why opentruck", "/why", "WebPage", { dateModified: PROGRESS_UPDATED }),
  }, { sample: SPEED_SAMPLE });
});

app.get("/competitors", (_req, res) => {
  page(res, "competitors", {
    title: "opentruck and the other truck sim multiplayer projects",
    description: "TruckersMP, SCS Convoy, Open Road MP, HaulMP and HauloraMP next to opentruck: what each has, what each has done, and who runs the servers.",
    path: "/competitors",
    nav: "competitors",
    wide: true,
    ld: seo.page("Competitors", "/competitors", "WebPage", { dateModified: COMPETITORS_CHECKED }),
  }, { columns, matrix, ours, projects, checked: COMPETITORS_CHECKED });
});

const RAIN_SAMPLE = highlight(`local ot = require("@opentruck")

ot.onCommand("rain", function(p, args)
    local minutes = tonumber(args) or 5
    ot.weather.set(true, minutes)
    ot.say(\`{p.name} ordered {minutes} minutes of rain\`)
end, "[minutes] - make it rain")`);

app.get("/docs", async (_req, res) => {
  const { groups } = await docs.all();
  page(res, "docs", {
    title: "opentruck docs: play, host and write plugins",
    description: "How to join an opentruck server, run your own on Windows or Linux, and script it in Luau. Planned features are marked.",
    path: "/docs",
    nav: "docs",
    ld: seo.page("Docs", "/docs"),
  }, { groups, sample: RAIN_SAMPLE });
});

app.get("/docs/all", async (_req, res) => {
  const { groups } = await docs.all();
  page(res, "docsall", {
    title: "The opentruck plugin API on one page",
    description: "Every function, event and setting in the opentruck plugin API, on one searchable page.",
    path: "/docs/all",
    nav: "docs",
    wide: true,
    ld: seo.doc("Everything in the API", "/docs/all"),
  }, { groups, lists: docs.functions(), current: "all" });
});

// /docs/models: the groups, or what ?q= finds. /docs/models/<group>: its models. Both in pages of 100 (?page=).
app.get("/docs/models{/:group}", async (req, res, next) => {
  const { groups } = await docs.all();
  const group = req.params.group ? models.group(req.params.group) : undefined;
  if (req.params.group && !group) return next();
  const query = !group && typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
  const solid = !group && req.query.solid === "1";
  const front = !group && !query && !solid;
  const list = Models.page(group ? group.models : front ? [] : models.find(query, solid), Number(req.query.page ?? 1));
  if (!list) return next();
  const path = group?.path ?? "/docs/models";
  const link = (n: number) => `${path}?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(solid ? { solid: "1" } : {}), page: String(n) })}`;
  page(res, "models", {
    title: group ? `${group.title}: ATS models - opentruck docs` : "American Truck Simulator model list - opentruck docs",
    description: group
      ? `${group.models.length} American Truck Simulator models with pictures, paths and sizes: ${group.title.toLowerCase()}.`
      : `Paths, sizes and pictures of ${models.count} models in American Truck Simulator, for props on an opentruck server.`,
    path,
    nav: "docs",
    wide: true,
    noindex: !group && !front,
    ld: seo.doc(group?.title ?? "Models", path),
  }, {
    groups, current: "models", front, group, query, solid, list, sections: models.sections,
    count: models.count.toLocaleString("en-US"), solidCount: models.solidCount,
    heading: group?.title ?? (query ? `Models with "${query}"` : solid ? "Models trucks can hit" : "Models"),
    prev: list.page > 1 ? link(list.page - 1) : "", next: list.page < list.pages ? link(list.page + 1) : "",
  });
});

// /docs/names: the three lists, or what ?q= finds. /docs/names/<list>, and /docs/names/<list>/<short name> for one of them.
app.get("/docs/names{/:kind}{/:id}", async (req, res, next) => {
  const { groups } = await docs.all();
  const list = req.params.kind ? names.list(req.params.kind) : undefined;
  const item = list && req.params.id ? names.item(list.kind, req.params.id) : undefined;
  if ((req.params.kind && !list) || (req.params.id && !item)) return next();
  const query = !list && typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
  const front = !list && !query;
  const path = item?.path ?? list?.path ?? "/docs/names";
  const heading = item?.name ?? list?.title ?? (query ? `Names with "${query}"` : "Names for jobs");
  page(res, "names", {
    title: item ? `${item.name} (${item.id}): ATS ${list!.title.toLowerCase()} - opentruck docs`
      : list ? `American Truck Simulator ${list.title.toLowerCase()} and their short names - opentruck docs`
      : "American Truck Simulator city, company and cargo names - opentruck docs",
    description: item ? `${item.name} is ${item.id} in American Truck Simulator's files. What it goes with in a job.`
      : list ? `The short names of ${list.items.length} ${list.title.toLowerCase()} in American Truck Simulator, for jobs on an opentruck server.`
      : "The short names of every city, company and cargo in American Truck Simulator, and which ones go together in a job.",
    path,
    nav: "docs",
    wide: true,
    noindex: Boolean(item || query),
    ld: seo.doc(heading, path),
  }, { groups, current: "names", front, list, item, query, heading, lists: names.lists, found: query ? names.find(query) : [] });
});

app.get("/docs/:slug", async (req, res, next) => {
  const { groups } = await docs.all();
  const found = docs.get(req.params.slug);
  if (!found) return next();
  page(res, "doc", {
    title: `${found.page.title} - opentruck docs`,
    description: found.page.description,
    path: found.page.path,
    nav: "docs",
    wide: true,
    ld: seo.doc(found.page.title, found.page.path),
  }, { groups, doc: found.page, prev: found.prev, next: found.next, current: found.page.slug });
});

app.get("/team", async (_req, res) => {
  const groups = await team.list();
  page(res, "team", {
    title: "The opentruck team",
    description: "The people who build and test opentruck, a multiplayer mod for American Truck Simulator.",
    path: "/team",
    nav: "team",
    ld: seo.team(groups),
  }, { groups });
});

app.get("/blog", async (_req, res) => {
  const all = await posts.list();
  page(res, "blog", {
    title: "opentruck dev log",
    description: "Notes from building opentruck, a multiplayer mod for American Truck Simulator. Newest first, failures included.",
    path: "/blog",
    nav: "blog",
    ld: seo.blog(all),
  }, { posts: all });
});

app.get("/blog/feed.xml", async (_req, res) => {
  res.type("application/rss+xml").send(seo.feed(await posts.list()));
});

app.get("/blog/:slug", async (req, res, next) => {
  const found = await posts.get(req.params.slug);
  if (!found) return next();
  const { post } = found;
  page(res, "post", {
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    nav: "blog",
    ogType: "article",
    ld: seo.post(post),
    noindex: post.draft,
  }, { ...found, author: post.author ?? config.author.name });
});

app.get("/sitemap.xml", async (_req, res) => res.type("application/xml").send(seo.sitemap(await posts.list(), posts.lastModified(), (await docs.all()).pages, [...models.groups, ...names.lists].map((g) => g.path))));
app.get("/robots.txt", (_req, res) => res.type("text/plain").send(seo.robots()));
app.get("/llms.txt", async (_req, res) => res.type("text/plain; charset=utf-8").send(seo.llms(await posts.list(), (await docs.all()).pages)));

app.use((req, res) => {
  res.status(404);
  page(res, "error", { title: "Page not found", description: "This page doesn't exist.", path: req.path, noindex: true },
    { heading: "Page not found", message: "Nothing lives at this address. If a link brought you here, it's probably got a typo." });
});
const onError: ErrorRequestHandler = (err, req, res, _next) => {
  console.error(`[err] ${req.method} ${req.originalUrl}:`, err);
  res.status(500);
  page(res, "error", { title: "Server error", description: "Something broke.", path: req.path, noindex: true },
    { heading: "Server error", message: "Something went wrong on the server. Try again in a minute." });
};
app.use(onError);

app.listen(config.port, config.host, () => {
  console.log(`[site] http://${config.host}:${config.port}/  public=${config.publicUrl}  posts=${posts.lastModified() || "none"}  dev=${config.dev}`);
});
