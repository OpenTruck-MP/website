// The servers and players on /map. Game servers send them to POST /api/map every few seconds (mapfeed.cpp in the server
// repo), the page reads GET /api/map. Kept in memory only: a server that stops sending is gone after a minute.
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";

export const MAX_BODY = 128 * 1024;
const MAX_SERVERS = 500, SERVERS_PER_IP = 10, MAX_PLAYERS = 255, MAX_ZONES = 200, MAX_CORNERS = 24;
const MIN_GAP_MS = 1500, SERVER_MS = 75_000, PLAYERS_MS = 20_000;
const GAMES = ["ats", "ets2"], MODES = ["freeroam", "convoy", "company", "roleplay"];
const ADDRESS = /^(?=.{1,106}$)[a-z0-9]([a-z0-9.-]{0,98}[a-z0-9])?(:[1-9][0-9]{0,4})?$/i;

interface Player { id: number; name: string; x: number; z: number; heading: number; speed: number; trailer: boolean }
interface Zone { name: string; x: number; z: number; r: number; ghost: boolean; corners?: number[] }
interface Server { ip: string; at: number; name: string; game: string; online: number; max: number; locked: boolean; tags: string[]; address: string; players: Player[]; zones: Zone[] }
interface Marks { official: string[]; verified: string[]; blocked: string[] }

const text = (v: unknown, max: number): string =>
  typeof v === "string" ? [...v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "")].slice(0, max).join("").trim() : "";
const number = (v: unknown, min: number, max: number): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;

export class LiveMap {
  private servers = new Map<string, Server>();
  private marks: Marks = { official: [], verified: [], blocked: [] };
  private marksTime = -1;

  constructor(private marksFile: string, private now: () => number = Date.now) {}

  // Returns the HTTP status for the game server.
  take(token: string | undefined, ip: string, body: string): number {
    if (!token || !/^[0-9a-f]{32}$/.test(token)) return 401;
    const id = createHash("sha256").update(token).digest("hex").slice(0, 12);
    if (this.readMarks().blocked.includes(id)) {
      this.servers.delete(id);
      return 403;
    }
    let sent: Record<string, unknown>;
    try { sent = JSON.parse(body); } catch { return 400; }
    if (!sent || typeof sent !== "object") return 400;
    if (sent.stop === true) {
      this.servers.delete(id);
      return 200;
    }
    this.prune();
    const now = this.now(), old = this.servers.get(id);
    if (old && now - old.at < MIN_GAP_MS) return 429;
    if (!old && (this.servers.size >= MAX_SERVERS || [...this.servers.values()].filter((s) => s.ip === ip).length >= SERVERS_PER_IP)) return 429;

    const game = String(sent.game), max = number(sent.max, 1, 255), online = number(sent.online, 0, 255);
    if (!GAMES.includes(game) || max === null || online === null || !Array.isArray(sent.players) || sent.players.length > MAX_PLAYERS) return 400;
    const players: Player[] = [];
    for (const p of sent.players) {
      const at = [number(p?.id, 1, 65535), number(p?.x, -1e6, 1e6), number(p?.z, -1e6, 1e6)];
      const name = text(p?.name, 32);
      if (at.includes(null) || !name) continue;
      players.push({
        id: at[0]!, x: Math.round(at[1]!), z: Math.round(at[2]!), name, trailer: p.trailer === true,
        heading: number(p.heading, 0, 360) ?? 0, speed: Math.round(number(p.speed, 0, 200) ?? 0),
      });
    }
    // Older servers don't send zones, and a bad one is no reason to refuse the players.
    const zones: Zone[] = [];
    for (const z of Array.isArray(sent.zones) ? sent.zones.slice(0, MAX_ZONES) : []) {
      const at = [number(z?.x, -1e6, 1e6), number(z?.z, -1e6, 1e6), number(z?.r, 10, 100_000)];
      if (at.includes(null) || typeof z.name !== "string" || !/^[a-z0-9_-]{1,24}$/.test(z.name)) continue;
      const zone: Zone = { name: z.name, x: Math.round(at[0]!), z: Math.round(at[1]!), r: Math.round(at[2]!), ghost: z.ghost === true };
      if (z.corners !== undefined) {  // x, z, x, z, ... r goes around all of them
        if (!Array.isArray(z.corners) || z.corners.length < 6 || z.corners.length > 2 * MAX_CORNERS || z.corners.length % 2) continue;
        const corners = z.corners.map((c: unknown) => number(c, -1e6, 1e6));
        if (corners.includes(null)) continue;
        zone.corners = corners.map(Math.round);
      }
      zones.push(zone);
    }
    // Older servers only say "locked", which is a password or an allowlist.
    const tags = [MODES.includes(String(sent.mode)) ? String(sent.mode) : "", ...["password", "allowlist", "traffic", "plugins"].filter((t) => sent[t] === true)].filter(Boolean);
    if (sent.locked === true && !tags.includes("password") && !tags.includes("allowlist")) tags.push("private");
    const address = typeof sent.address === "string" && ADDRESS.test(sent.address) ? sent.address : "";  // only if the owner set one
    this.servers.set(id, { ip, at: now, game, max, online: Math.max(online, players.length), locked: sent.locked === true, name: text(sent.name, 64) || "Unnamed server", tags, address, players, zones });
    if (!old) console.log(`[map] new server ${id} "${this.servers.get(id)!.name}" from ${ip}`);
    return 200;
  }

  list(game: string) {
    this.prune();
    const marks = this.readMarks(), now = this.now();
    return [...this.servers]
      .filter(([, s]) => s.game === game)
      .map(([id, s]) => ({
        id, name: s.name, online: s.online, max: s.max, locked: s.locked, tags: s.tags, address: s.address,
        tag: marks.official.includes(id) ? "official" : marks.verified.includes(id) ? "verified" : "",
        players: now - s.at < PLAYERS_MS ? s.players : [], zones: s.zones,
      }))
      .sort((a, b) => Number(b.tag === "official") - Number(a.tag === "official") || b.online - a.online || a.name.localeCompare(b.name, "en"));
  }

  // For the front page: every server of both games.
  totals(): { players: number; servers: number } {
    this.prune();
    const all = [...this.servers.values()];
    return { players: all.reduce((sum, s) => sum + s.online, 0), servers: all.length };
  }

  private prune(): void {
    const now = this.now(), blocked = this.readMarks().blocked;
    for (const [id, s] of this.servers) if (now - s.at > SERVER_MS || blocked.includes(id)) this.servers.delete(id);
  }

  // Read again when the file changes, so blocking a server needs no restart. No file = nobody is marked.
  private readMarks(): Marks {
    let time = 0;
    try { time = statSync(this.marksFile).mtimeMs; } catch { /* no file */ }
    if (time === this.marksTime) return this.marks;
    this.marksTime = time;
    if (!time) return (this.marks = { official: [], verified: [], blocked: [] });
    try {
      const read = JSON.parse(readFileSync(this.marksFile, "utf8"));
      const ids = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
      this.marks = { official: ids(read.official), verified: ids(read.verified), blocked: ids(read.blocked) };
    } catch (err) {
      console.error(`[map] ${this.marksFile} isn't valid, keeping the old one:`, err);
    }
    return this.marks;
  }
}
