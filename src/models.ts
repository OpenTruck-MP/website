// The model list at /docs/models: data/models.tsv (one line per model of the game's map editor catalog) sorted into the
// groups below, with a picture and a spinning one per model from MODEL_ICONS_DIR. README "The model list".
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { escapeHtml } from "./posts.ts";

export interface Model {
  path: string;
  pathHtml: string;   // breaks lines at / and _
  name: string;
  size: string;       // "0.4 x 0.7 x 7 m", empty without a picture
  dlc: string;        // what you need to own to see it, empty = everyone has it
  solid: boolean;     // has a collision file, so solid = true does something
  icon: string;       // address of the still picture, empty = none
  spin: string;
  looks: string[];    // only when there is more than one
  variants: string[];
  search: string;
}
export interface ModelGroup { slug: string; title: string; path: string; models: Model[] }
export interface ModelSection { title: string; groups: ModelGroup[] }
export interface ModelPage { models: Model[]; total: number; page: number; pages: number }

export const PER_PAGE = 100;

export const STATES: Record<string, string> = {
  ar: "Arkansas", az: "Arizona", ca: "California", co: "Colorado", ia: "Iowa", id: "Idaho", il: "Illinois", ks: "Kansas", la: "Louisiana",
  mo: "Missouri", mt: "Montana", ne: "Nebraska", nm: "New Mexico", nv: "Nevada", ok: "Oklahoma", or: "Oregon", sd: "South Dakota",
  tx: "Texas", ut: "Utah", wa: "Washington", wy: "Wyoming",
};
const DLC: Record<string, string> = { ...STATES, arizona: "Arizona", nevada: "Nevada", oversize: "Special Transport",
  heavy_cargo: "Heavy Cargo Pack", farm_machinery: "Farm Machinery", forest_harvesting: "Forest Harvesting", jcb: "JCB", bobcat: "Bobcat",
  krone_agriculture: "Krone Agriculture", volvo_construction: "Volvo Construction", kenworth_t680: "Kenworth T680", peterbilt_579: "Peterbilt 579",
  westernstar_49x: "Western Star 49X" };
// "dlc_tx" -> "Texas", "" -> ""
export const dlcName = (dlc: string): string => { const own = dlc.replace(/^dlc_/, ""); return DLC[own] ?? own.replaceAll("_", " "); };

// The first match wins, so the narrow ones come first inside a section and the catch-alls sit at the end.
const SECTIONS: [string, [string, string, RegExp][]][] = [
  ["Props", [
    ["barriers", "Barriers and fences", /^\/(model|asset)\/(barrier|railing|fences?)\//],
    ["logos", "Company logos", /^\/model\/sign\/company_logos\/|\/decorative_logos\//],
    ["signs", "Signs", /^\/model2?\/sign\//],
    ["billboards", "Billboards and shop signs", /^\/model\/advert\//],
    ["street", "Street", /^\/model\/props\/(street|lamp|garage|food)\/|^\/model\/lamp\//],
    ["road", "Road", /^\/model\/(props\/road|road_island)\//],
    ["construction", "Construction", /^\/(model|asset)\/(props\/)?construction\//],
    ["farm", "Farm and country", /^\/(model|asset)\/(props\/)?(farm|farming|country)\//],
    ["power", "Power lines and pipes", /^\/(model|asset)\/(props\/)?distribution\//],
    ["events", "Events", /^\/model\/(event|particles?)\//],
    ["props", "Other props", /^\/(model2?|asset|vehicle)\/(props|uni|animated|decal)\//],
  ]],
  ["Vehicles", [
    ["trailers", "Trailers", /trailer/],
    ["trucks", "Trucks", /^\/model\/parked_trucks/],
    ["cars", "Cars, vans and buses", /^\/model\/parked_|^\/vehicle\/(car|ai)\//],
    ["machines", "Machines", /^\/vehicle\/machine\//],
    ["ships", "Ships and boats", /^\/(model|asset|vehicle)\/ship\//],
    ["trains", "Trains", /^\/(model|vehicle)\/(train|railcar)\//],
    ["aircraft", "Aircraft", /^\/model\/aircraft\//],
    ["vehicles", "Other vehicles", /^\/(model2?|asset|vehicle)\/vehicles?\/|^\/vehicle\//],
  ]],
  ["Nature", [
    ["rocks", "Rocks", /^\/(model|asset)\/(rock|stone)\//],
    ["plants", "Trees and plants", /^\/(model|asset)\/vegetation\//],
    ["hills", "Hills and water", /^\/(model|asset)\/(hill|water)\//],
    ["people-animals", "People and animals", /^\/(model|asset)\/(mover|animal|character)\//],
  ]],
  ["Buildings", [
    ["shops", "Shops and hotels", /^\/model\/building\/(shop|hotel|bank)\//],
    ["houses", "Houses and flats", /^\/model\/building\/(house|flat)\//],
    ["industry", "Industry and warehouses", /^\/model\/building\/(industrial|logistic|distribution)\/|^\/(model|asset)\/(logistic|sawmill)\//],
    ["depots", "Depots", /^\/(prefab2?|asset\/prefab)\//],
    ["bridges", "Bridges and tunnels", /^\/model\/(bridge|pillar|tunnel|underground)\//],
    ["buildings", "Other buildings", /^\/(model2?|asset)\/(building|landmark|carwash)\//],
  ]],
  ["Made for one place", [
    ["stops", "Truck stops and rest stops", /^\/model\/panorama\/(truck|rest)_stop\//],
    ...Object.entries(STATES).map(([k, name]): [string, string, RegExp] => [name.toLowerCase().replace(" ", "-"), name, new RegExp(`^/model/panorama/${k}_`)]),
    ["other", "Everything else", /^/],
  ]],
];

const metres = (v: string): string => String(Number(Number(v) >= 10 ? Number(v).toFixed(0) : v));
const several = (v: string): string[] => (v.includes(",") ? v.split(",") : []);

export class Models {
  sections: ModelSection[] = [];
  count = 0;
  private all: Model[] = [];
  constructor(private file: string, private iconsDir: string) {}

  async load(): Promise<this> {
    const pictures = existsSync(this.iconsDir);
    const text = await readFile(this.file, "utf8");
    this.sections = SECTIONS.map(([title, groups]) => ({ title, groups: groups.map(([slug, name]) => ({ slug, title: name, path: `/docs/models/${slug}`, models: [] })) }));
    const rules = SECTIONS.flatMap(([, groups], s) => groups.map(([, , re], g) => ({ re, group: this.sections[s].groups[g] })));
    this.all = text.split(/\r?\n/).filter(Boolean).map((line) => {
      const [path, name, w, h, l, archive, solid, icon, looks, variants] = line.split("\t");
      const own = path.slice(path.lastIndexOf("/") + 1, -4);
      const address = `/static/models${path.slice(0, -4)}`;
      const dlc = /^dlc_(.*)\.scs$/.exec(archive)?.[1];
      const model: Model = {
        path, pathHtml: escapeHtml(path).replace(/([/_])(?=.)/g, "$1<wbr>"), name: name || own.replaceAll("_", " "),
        size: icon === "1" ? `${metres(w)} x ${metres(h)} x ${metres(l)} m` : "",
        dlc: dlcName(dlc ?? ""),
        solid: solid === "1",
        icon: pictures && icon === "1" ? `${address}.webp` : "",
        spin: pictures && icon === "1" ? `${address}.spin.webp` : "",
        looks: several(looks), variants: several(variants),
        search: `${path} ${name}`.toLowerCase(),
      };
      rules.find((r) => r.re.test(path))!.group.models.push(model);
      return model;
    });
    this.sections = this.sections.map((s) => ({ ...s, groups: s.groups.filter((g) => g.models.length) }));
    this.count = this.all.length;
    return this;
  }

  get groups(): ModelGroup[] { return this.sections.flatMap((s) => s.groups); }

  group(slug: string): ModelGroup | undefined { return this.groups.find((g) => g.slug === slug); }

  get solidCount(): number { return this.all.filter((m) => m.solid).length; }

  // Models with every word somewhere in the path or the name.
  find(query: string, solid: boolean): Model[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return this.all.filter((m) => (m.solid || !solid) && words.every((w) => m.search.includes(w)));
  }

  static page(models: Model[], page: number): ModelPage | undefined {
    const pages = Math.max(1, Math.ceil(models.length / PER_PAGE));
    if (!Number.isInteger(page) || page < 1 || page > pages) return undefined;
    return { models: models.slice((page - 1) * PER_PAGE, page * PER_PAGE), total: models.length, page, pages };
  }
}
