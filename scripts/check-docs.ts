// bun run check-docs [path to luau-analyze]: holds docs/*.md against the plugin API and against each other.
// Reads the plugins and shared repos, cloned next to this one, or PLUGINS_DIR, SHARED_DIR and LUAU_ANALYZE.
//  1. every function, event and Player field in the plugins repo's opentruck.d.luau and opentruck_client.luau is in the docs
//  2. every ot.x / p:x the docs name without a * exists, and every one with a * doesn't (then it's time to drop the *)
//  3. links between pages, and to headings, go somewhere
//  4. every ```luau sample type-checks (needs luau-analyze from its tools/fetch_luau_analyze.ps1; skipped with a note without it)
//  5. the packet sizes behind the --hz upload graph are the protocol's
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PACKET } from "../src/bandwidth.ts";
import { Docs } from "../src/docs.ts";

const SITE = join(import.meta.dir, "..");
const PLUGINS = resolve(process.env.PLUGINS_DIR || join(SITE, "..", "plugins"));
const SHARED = resolve(process.env.SHARED_DIR || join(SITE, "..", "shared"));
const problems: string[] = [];
const docs = await new Docs(join(SITE, "docs"), false).load();
const source = new Map(docs.pages.map((p) => [p.slug, readFileSync(join(SITE, "docs", `${p.slug}.md`), "utf8")]));

const api = new Set<string>();
const server = readFileSync(join(PLUGINS, "opentruck.d.luau"), "utf8");
const [player, module] = server.slice(server.indexOf("declare class Player")).split("declare opentruck");
for (const m of player.matchAll(/^    (?:function )?(\w+)[:(]/gm)) api.add(`p.${m[1]}`);
let table = "";
for (const m of module.matchAll(/^( {4}| {8})(\w+): (\{$)?/gm)) {
  if (m[1].length === 4) table = m[3] ? m[2] : "";
  if (!m[3]) api.add(m[1].length === 8 && table ? `ot.${table}.${m[2]}` : `ot.${m[2]}`);
}
const client = readFileSync(join(PLUGINS, "opentruck_client.luau"), "utf8");
const types = new Map([...client.matchAll(/^export type (\w+) = \{\n([\s\S]*?)^\}/gm)].map((m) => [m[1], [...m[2].matchAll(/^    (\w+): (\w+)?/gm)]]));
for (const [, name, type] of types.get("Opentruck") ?? []) {
  const subs = types.get(type ?? "");
  if (!subs || name === "me") api.add(`ot.${name}`);
  else for (const [, sub] of subs) api.add(`ot.${name}.${sub}`);
}

const named = new Set<string>();
for (const [slug, md] of source) {
  const prose = md.replace(/```[\s\S]*?```/g, "");
  for (const code of prose.matchAll(/`([^`\n]+)`( \*)?/g))
    for (const m of code[1].matchAll(/\b(ot|p)[.:]([a-zA-Z_]+(?:\.[a-zA-Z_]+)*)/g)) {
      const name = `${m[1]}.${m[2]}`;
      const inRow = new RegExp(`^\\|[^|]*${code[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^|]* \\* \\|`, "m").test(prose);
      const planned = Boolean(code[2]) || inRow;
      named.add(name);
      if (!planned && !api.has(name)) problems.push(`${slug}: \`${name}\` isn't in the API (planned? add " *")`);
      if (planned && api.has(name)) problems.push(`${slug}: \`${name}\` has a * but exists now`);
    }
}
for (const name of api) if (!named.has(name)) problems.push(`not documented: ${name}`);

const ids = new Map(docs.pages.map((p) => [p.path, new Set(p.headings.map((h) => h.id))]));
const OTHER = new Set(["/docs", "/docs/all", "/docs/models", "/docs/names", "/progress", "/downloads", "/map", "/privacy"]);
for (const p of docs.pages)
  for (const m of p.html.matchAll(/href="([^"]+)"/g)) {
    if (/^https?:/.test(m[1])) continue;
    const [path, id] = m[1].replace(/\?[^#]*/, "").split("#");
    const target = path || p.path;
    if (!ids.has(target) && !OTHER.has(target)) problems.push(`${p.slug}: dead link ${m[1]}`);
    else if (id && !ids.get(target)?.has(id)) problems.push(`${p.slug}: no heading for ${m[1]}`);
  }

const protocol = readFileSync(join(SHARED, "otp.h"), "utf8");
for (const [name, bytes] of Object.entries(PACKET))
  if (!protocol.includes(`static_assert(sizeof(${name}) == ${bytes},`) && !new RegExp(`struct ${name} \\{ +// ${bytes} bytes`).test(protocol))
    problems.push(`src/bandwidth.ts: ${name} isn't ${bytes} bytes in otp.h any more`);

const analyze = resolve(process.argv[2] || process.env.LUAU_ANALYZE || join(PLUGINS, "third_party", "luau-cli", "luau-analyze.exe"));
let samples = 0;
if (existsSync(analyze)) {
  const dir = mkdtempSync(join(tmpdir(), "ot-docs-"));
  for (const side of ["server", "client"]) {
    mkdirSync(join(dir, side));
    copyFileSync(join(PLUGINS, side === "server" ? "opentruck.luau" : "opentruck_client.luau"), join(dir, side, "opentruck.luau"));
    writeFileSync(join(dir, side, ".luaurc"), JSON.stringify({ languageMode: "strict", aliases: { opentruck: "./opentruck" } }));
  }
  const files: string[] = [];
  for (const [slug, md] of source)
    for (const m of md.matchAll(/```luau ?([^\n]*)\n([\s\S]*?)```/g)) {
      if (m[1] === "planned") continue;
      const file = `${m[1].startsWith("client") ? "client" : "server"}/${slug}-${++samples}.luau`;
      writeFileSync(join(dir, file), m[2]);
      files.push(file);
    }
  const run = Bun.spawnSync([analyze, ...files], { cwd: dir });
  const out = (run.stdout.toString() + run.stderr.toString()).trim();
  // samples may be fragments, so an unused local is fine
  problems.push(...out.split("\n").filter((l) => l.trim() && !/(Local|Import|Function)Unused/.test(l)));
  rmSync(dir, { recursive: true });
} else console.log("samples not type-checked: no luau-analyze (tools\\fetch_luau_analyze.ps1 in the plugins repo)");

for (const p of problems) console.log(p);
console.log(`${docs.pages.length} pages, ${api.size} API names, ${samples} samples, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
