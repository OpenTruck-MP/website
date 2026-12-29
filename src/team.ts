// The /team page reads site/team.json (README "Team page"), so adding someone is an edit to that file, not to code.
// Read once at start-up; in dev mode on every request.
import { readFile } from "node:fs/promises";

export interface Member {
  name: string;
  role?: string;      // one line: what they do on the project
  avatar?: string;    // file in public/img/team/, e.g. "airplanegobrr.png" (square, 160 px or more)
  discord?: string;   // Discord username, shown as text
  links?: { github?: string; website?: string };
}
export interface Group { name: string; about?: string; members: Member[] }

export class Team {
  private groups: Group[] = [];
  constructor(private file: string, private dev: boolean) {}

  async load(): Promise<this> {
    const data = JSON.parse(await readFile(this.file, "utf8")) as { groups?: Group[] };
    if (!Array.isArray(data.groups)) throw new Error(`${this.file}: needs a "groups" array`);
    for (const g of data.groups) {
      if (!g.name || !Array.isArray(g.members)) throw new Error(`${this.file}: every group needs "name" and "members"`);
      for (const m of g.members) if (!m.name) throw new Error(`${this.file}: a member of "${g.name}" has no "name"`);
    }
    this.groups = data.groups;
    return this;
  }

  async list(): Promise<Group[]> {
    if (this.dev) await this.load();
    return this.groups;
  }
}
