// "On the road" on the front page: how many people are playing, and the jobs they finished. Every game that's on a server sends
// POST /api/stats once a minute (net/stats.cpp in the client repo), with a random number for that session. So the count doesn't
// depend on what a server's owner shares. Who is on is only in memory. The totals are in a small database, by month and game.
import { Database } from "bun:sqlite";

export const MAX_STATS_BODY = 4096;
const PLAYER_MS = 150_000;  // two pings and a bit
const MAX_PLAYERS = 20_000, PLAYERS_PER_IP = 12, HOUR_MS = 3_600_000, JOBS_PER_IP_HOUR = 40, MAX_KM = 10_000, MAX_JOBS = 20;
const KEEP_JOB_IDS = 50_000;
const GAMES = ["ats", "ets2"];

interface Player { ip: string; at: number }

export class Stats {
  private players = new Map<string, Player>();
  private seen = new Set<string>();  // job numbers we counted: a client sends one again when our answer got lost
  private jobTimes = new Map<string, number[]>();
  private db: Database;
  private jobs = 0;
  private km = 0;

  constructor(file: string, private now: () => number = Date.now) {
    this.db = new Database(file, { create: true });
    this.db.run("CREATE TABLE IF NOT EXISTS jobs (month TEXT, game TEXT, jobs INTEGER NOT NULL, km INTEGER NOT NULL, PRIMARY KEY (month, game))");
    const sum = this.db.query("SELECT COALESCE(SUM(jobs), 0) jobs, COALESCE(SUM(km), 0) km FROM jobs").get() as { jobs: number; km: number };
    this.jobs = sum.jobs;
    this.km = sum.km;
  }

  // Returns the HTTP status for the client. 400 = don't send this again, 429 = later.
  take(ip: string, body: string): number {
    let sent: { id?: unknown; game?: unknown; stop?: unknown; jobs?: unknown };
    try { sent = JSON.parse(body); } catch { return 400; }
    if (!sent || typeof sent !== "object" || typeof sent.id !== "string" || !/^[0-9a-f]{32}$/.test(sent.id) || !GAMES.includes(String(sent.game))) return 400;
    if (sent.stop === true) {
      this.players.delete(sent.id);
      return 200;
    }
    const jobs: { id: string; km: number }[] = [];
    if (sent.jobs !== undefined) {
      if (!Array.isArray(sent.jobs) || sent.jobs.length > MAX_JOBS) return 400;
      for (const j of sent.jobs) {
        if (typeof j?.id !== "string" || !/^[0-9a-f]{16}$/.test(j.id) || !Number.isInteger(j.km) || j.km < 0 || j.km > MAX_KM) return 400;
        if (!this.seen.has(j.id) && !jobs.some((other) => other.id === j.id)) jobs.push({ id: j.id, km: j.km });
      }
    }
    this.prune();
    const now = this.now();
    if (!this.players.has(sent.id) && (this.players.size >= MAX_PLAYERS || [...this.players.values()].filter((p) => p.ip === ip).length >= PLAYERS_PER_IP)) return 429;
    this.players.set(sent.id, { ip, at: now });
    if (jobs.length) {
      const times = (this.jobTimes.get(ip) ?? []).filter((t) => now - t < HOUR_MS);
      if (times.length + jobs.length > JOBS_PER_IP_HOUR) return 429;
      this.jobTimes.set(ip, [...times, ...jobs.map(() => now)]);
      const km = jobs.reduce((sum, j) => sum + j.km, 0);
      this.db.query("INSERT INTO jobs VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET jobs = jobs + excluded.jobs, km = km + excluded.km")
        .run(new Date(now).toISOString().slice(0, 7), String(sent.game), jobs.length, km);
      this.jobs += jobs.length;
      this.km += km;
      for (const j of jobs) this.seen.add(j.id);
      for (const id of this.seen) {  // the oldest first
        if (this.seen.size <= KEEP_JOB_IDS) break;
        this.seen.delete(id);
      }
    }
    return 200;
  }

  totals(): { players: number; jobs: number; km: number } {
    this.prune();
    return { players: this.players.size, jobs: this.jobs, km: this.km };
  }

  private prune(): void {
    const now = this.now();
    for (const [id, p] of this.players) if (now - p.at > PLAYER_MS) this.players.delete(id);
    for (const [ip, times] of this.jobTimes) if (now - times[times.length - 1] > HOUR_MS) this.jobTimes.delete(ip);
  }
}
