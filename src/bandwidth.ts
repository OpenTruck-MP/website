// The upload graph and table under `--hz` in docs/server-options.md (a ```bandwidth block).
// The server sends every player's position to every other player: players * (players - 1) * rate * packet size.
// `bun run check-docs` holds these sizes against otp.h in the shared repo.
export const PACKET = { header: 12, state_body: 73, trailer_pose: 40, state_extras: 5, state_drive: 16 };
const UDP_IP = 28;
const BYTES = Object.values(PACKET).reduce((a, b) => a + b, UDP_IP);
const DEFAULT_HZ = 20, MAX_PLAYERS = 32, HEADROOM = 1.5;

export const uploadMbit = (players: number, hz: number): number => (players * (players - 1) * hz * BYTES * 8) / 1e6;

// 1.5 times the traffic, rounded up to 1 or the next 5 Mbit/s
export const recommendedMbit = (players: number, hz: number): number => {
  const need = uploadMbit(players, hz) * HEADROOM;
  return need <= 1 ? 1 : Math.ceil(need / 5) * 5;
};

const W = 480, H = 290, LEFT = 40, RIGHT = 400, TOP = 34, BOTTOM = 238, Y_MAX = 45;
const x = (players: number): number => LEFT + (players / MAX_PLAYERS) * (RIGHT - LEFT);
const y = (mbit: number): number => BOTTOM - (mbit / Y_MAX) * (BOTTOM - TOP);

function chart(): string {
  const grid = [0, 10, 20, 30, 40].map((v) =>
    `<line class="${v ? "bw-grid" : "bw-axis"}" x1="${LEFT}" x2="${RIGHT}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>` +
    `<text x="${LEFT - 8}" y="${(y(v) + 5).toFixed(1)}" text-anchor="end">${v}</text>`).join("");
  const ticks = [8, 16, 24, 32].map((n) => `<text x="${x(n)}" y="${BOTTOM + 21}" text-anchor="middle">${n}</text>`).join("");
  const lines = [10, 30, DEFAULT_HZ].map((hz) => {
    const points = Array.from({ length: MAX_PLAYERS }, (_, i) => `${x(i + 1).toFixed(1)},${y(uploadMbit(i + 1, hz)).toFixed(1)}`);
    const main = hz === DEFAULT_HZ ? " bw-main" : "";
    return `<polyline class="bw-line${main}" points="${points.join(" ")}"/>` +
      `<text class="bw-name${main}" x="${RIGHT + 8}" y="${(y(uploadMbit(MAX_PLAYERS, hz)) + 5).toFixed(1)}">--hz ${hz}</text>`;
  }).join("");
  const ends = [10, 20, 30].map((hz) => `${Math.round(uploadMbit(MAX_PLAYERS, hz))} at --hz ${hz}`).join(", ");
  return `<svg class="bw" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line graph of server upload by player count. With ${MAX_PLAYERS} players, in Mbit/s: ${ends}.">` +
    `<text x="0" y="14">Server upload, Mbit/s</text>${grid}${ticks}` +
    `<text x="${(LEFT + RIGHT) / 2}" y="${BOTTOM + 45}" text-anchor="middle">Players online</text>${lines}</svg>`;
}

export function bandwidthFigure(): string {
  const rows = [4, 8, 10, 16, 20, 24, 32].map((n) =>
    `<tr><td>${n}</td><td>${uploadMbit(n, DEFAULT_HZ).toFixed(1)} Mbit/s</td><td>${recommendedMbit(n, DEFAULT_HZ)} Mbit/s</td></tr>`).join("");
  return `<figure class="bw-fig">${chart()}</figure>\n<table><thead><tr><th>Players</th><th>Server sends at <code>--hz ${DEFAULT_HZ}</code></th>` +
    `<th>Recommended upload speed</th></tr></thead><tbody>${rows}</tbody></table>\n`;
}
