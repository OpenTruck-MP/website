// The short names at /docs/names: data/names.tsv (cities, companies and cargo of the game) with links between them.
// Made by a script from the game's files and the server's companies.txt. README "The name list".
import { readFile } from "node:fs/promises";
import { dlcName, STATES } from "./models.ts";

export type NameKind = "cities" | "companies" | "cargo";
export interface NameItem {
  id: string;
  name: string;
  path: string;
  dlc: string;            // what you need to own to have it, empty = everyone does
  state: string;          // cities only
  companies: NameItem[];  // a city's
  cities: NameItem[];     // a company's
  sends: NameItem[];      // cargo
  accepts: NameItem[];
  from: NameItem[];       // the companies that send a cargo
  to: NameItem[];
  search: string;
}
export interface NameList { kind: NameKind; title: string; path: string; items: NameItem[] }

const byName = (a: NameItem, b: NameItem): number => a.name.localeCompare(b.name, "en") || a.id.localeCompare(b.id, "en");
const stateName = (v: string): string => Object.values(STATES).find((s) => s.toLowerCase().replaceAll(" ", "_") === v) ?? v.replaceAll("_", " ");

export class Names {
  lists: NameList[] = [
    { kind: "cities", title: "Cities", path: "/docs/names/cities", items: [] },
    { kind: "companies", title: "Companies", path: "/docs/names/companies", items: [] },
    { kind: "cargo", title: "Cargo", path: "/docs/names/cargo", items: [] },
  ];
  constructor(private file: string) {}

  async load(): Promise<this> {
    const rows = (await readFile(this.file, "utf8")).split(/\r?\n/).filter(Boolean).map((line) => line.split("\t"));
    const add = (kind: NameKind, id: string, name: string, dlc: string, state = ""): void => {
      this.list(kind)!.items.push({
        id, name, dlc: dlcName(dlc), state, path: `/docs/names/${kind}/${id}`,
        companies: [], cities: [], sends: [], accepts: [], from: [], to: [], search: `${id} ${name} ${state}`.toLowerCase(),
      });
    };
    for (const [type, id, name, a, b] of rows) {
      if (type === "city") add("cities", id, name, b, stateName(a));
      else if (type === "company") add("companies", id, name, "");
      else add("cargo", id, name, a);
    }
    for (const list of this.lists) list.items.sort(byName);
    for (const [type, id, , cities, sends, accepts] of rows) {
      if (type !== "company") continue;
      const company = this.item("companies", id)!;
      const all = (kind: NameKind, ids: string): NameItem[] => ids.split(" ").filter(Boolean).map((v) => this.item(kind, v)!).sort(byName);
      company.cities = all("cities", cities);
      company.sends = all("cargo", sends);
      company.accepts = all("cargo", accepts);
      for (const c of company.cities) c.companies.push(company);
      for (const c of company.sends) c.from.push(company);
      for (const c of company.accepts) c.to.push(company);
    }
    for (const c of this.list("cities")!.items) c.companies.sort(byName);
    for (const c of this.list("cargo")!.items) { c.from.sort(byName); c.to.sort(byName); }
    return this;
  }

  list(kind: string): NameList | undefined { return this.lists.find((l) => l.kind === kind); }

  item(kind: string, id: string): NameItem | undefined { return this.list(kind)?.items.find((i) => i.id === id); }

  // Every list with what has all the words in its short name, name or state.
  find(query: string): NameList[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return this.lists.map((l) => ({ ...l, items: l.items.filter((i) => words.every((w) => i.search.includes(w))) })).filter((l) => l.items.length);
  }
}
