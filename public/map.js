// /map: the players of every server on a map (views/map.hbs). Data from /api/map every 5 s.
import * as maplibregl from "/static/maplibre/maplibre-gl.mjs";

const REFRESH_MS = 5000;
const rad = Math.PI / 180;

// The games lay their world out with a Lambert conic projection (def/climate.sii). This turns a spot in it back into
// longitude and latitude. `turn` is how far the game's north is off from the real one there, in degrees.
const lambert = ({ lat1, lat2, lat0, lon0, fx, fz }) => {
  const t = (lat) => Math.tan(Math.PI / 4 + (lat * rad) / 2);
  const n = Math.log(Math.cos(lat1 * rad) / Math.cos(lat2 * rad)) / Math.log(t(lat2) / t(lat1));
  const F = (Math.cos(lat1 * rad) * t(lat1) ** n) / n, rho0 = F / t(lat0) ** n;
  return (gx, gz) => {
    const x = gx * fx * rad, y = rho0 - gz * fz * rad;
    const theta = Math.atan2(x, y);
    return { lon: lon0 + theta / n / rad, lat: (2 * Math.atan((F / Math.hypot(x, y)) ** (1 / n))) / rad - 90, turn: theta / rad };
  };
};
const ats = lambert({ lat1: 33, lat2: 45, lat0: 39, lon0: -96, fx: 0.000176689948, fz: -0.00017706234 });
const europe = lambert({ lat1: 37, lat2: 65, lat0: 50, lon0: 15, fx: 0.0001729241463, fz: -0.000171570875 });
const GAMES = {
  ats: { place: ats, center: [-108, 39.5], zoom: 4 },
  ets2: {
    place(x, z) {
      const sx = Math.floor(x / 4000), sz = Math.floor(z / 4000);
      x -= 16660; z -= 4150;
      // Britain is built at a bigger scale than the rest
      if (sx <= -8 && sz <= -2 && sz >= -14 && !(sx === -8 && sz === -2)) { x = (x - 15550) * 0.75; z = (z - 2750) * 0.75; }
      return europe(x, z);
    },
    center: [11, 50], zoom: 3.6,
  },
};

const $ = (id) => document.getElementById(id);
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const points = (features) => ({ type: "FeatureCollection", features });
const point = (lon, lat, properties) => ({ type: "Feature", geometry: { type: "Point", coordinates: [lon, lat] }, properties });

let game = location.hash === "#ets2" ? "ets2" : "ats";
let chosen = "";  // a server id, "" = all of them
let servers = [], failed = false, asked = 0;
let map = null, ready = false;  // the list works without the map: it takes a moment, and some browsers can't draw it

$("livemap").hidden = false;
const cities = fetch("/static/map-cities.json").then((r) => r.json()).catch(() => ({}));
function arrow() {  // a truck's dot: an arrow pointing the way it drives
  const size = 48, c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.beginPath(); g.moveTo(24, 5); g.lineTo(39, 41); g.lineTo(24, 33); g.lineTo(9, 41); g.closePath();
  g.fillStyle = "#f28a2b"; g.strokeStyle = "#22170b"; g.lineWidth = 3.5; g.lineJoin = "round";
  g.fill(); g.stroke();
  return g.getImageData(0, 0, size, size);
}
const COLORS = [["land", "background-color", "--code-bg"], ["cities", "text-color", "--muted"], ["cities", "text-halo-color", "--code-bg"],
  ["city-dots", "circle-color", "--muted"], ["players", "text-color", "--text"], ["players", "text-halo-color", "--bg"]];
const paint = () => COLORS.forEach(([layer, key, name]) => map.setPaintProperty(layer, key, css(name)));

async function drawCities() {
  const now = game, list = (await cities)[now] ?? [];
  if (!ready || now !== game) return;
  map.getSource("cities").setData(points(list.map(([name, x, z]) => { const p = GAMES[now].place(x, z); return point(p.lon, p.lat, { name }); })));
}
function drawPlayers() {
  if (!ready) return;
  const { place } = GAMES[game];
  map.getSource("players").setData(points(servers.filter((s) => !chosen || s.id === chosen).flatMap((s) => s.players.map((p) => {
    const at = place(p.x, p.z);
    return point(at.lon, at.lat, { name: p.name, server: s.name, speed: p.speed, trailer: p.trailer, turn: p.heading + at.turn });
  }))));
}
function goTo(p) {
  if (!ready) return;
  const at = GAMES[game].place(p.x, p.z);
  map.flyTo({ center: [at.lon, at.lat], zoom: Math.max(map.getZoom(), 8) });
}
function drawSide() {
  const online = servers.reduce((sum, s) => sum + s.online, 0);
  $("map-status").textContent = failed ? "Can't reach the site, trying again" : servers.length ? `${plural(online, "player")} on ${plural(servers.length, "server")}` : "No servers are on right now";
  const focus = document.activeElement?.dataset?.key;
  $("map-servers").replaceChildren(...servers.map((s) => {
    const li = el("li"), button = el("button", "", "livemap-server");
    button.type = "button";
    button.dataset.key = s.id;
    button.setAttribute("aria-pressed", String(s.id === chosen));
    button.append(el("span", s.name), el("span", `${s.online}/${s.max}`, "livemap-count"));
    const notes = [s.tag, s.locked ? "private" : ""].filter(Boolean).join(", ");
    if (notes) button.append(el("small", notes));
    button.onclick = () => { chosen = chosen === s.id ? "" : s.id; drawSide(); drawPlayers(); };
    li.append(button);
    if (s.id === chosen) {
      const list = el("ul");
      for (const p of s.players) {
        const row = el("li"), go = el("button", p.name);
        go.type = "button";
        go.dataset.key = `${s.id}:${p.id}`;
        go.onclick = () => goTo(p);
        row.append(go);
        list.append(row);
      }
      if (s.online > s.players.length) list.append(el("li", `${s.online - s.players.length} not shown`, "livemap-hidden"));
      li.append(list);
    }
    return li;
  }));
  if (focus) [...$("map-servers").querySelectorAll("button")].find((b) => b.dataset.key === focus)?.focus();
}
async function refresh() {
  const mine = ++asked;
  try {
    const reply = await fetch(`/api/map?game=${game}`);
    if (!reply.ok) throw new Error(String(reply.status));
    const got = (await reply.json()).servers;
    if (mine !== asked) return;  // the other game was picked meanwhile
    servers = got;
    failed = false;
  } catch {
    if (mine !== asked) return;
    failed = true;
  }
  if (!servers.some((s) => s.id === chosen)) chosen = "";
  drawSide();
  drawPlayers();
}
function pick(next) {
  game = next;
  chosen = "";
  servers = [];
  history.replaceState(null, "", game === "ats" ? location.pathname : "#ets2");
  for (const b of document.querySelectorAll("[data-game]")) b.setAttribute("aria-pressed", String(b.dataset.game === game));
  map?.jumpTo({ center: GAMES[game].center, zoom: GAMES[game].zoom });
  drawPlayers();
  drawCities();
  refresh();
}

function startMap() {
  map = new maplibregl.Map({
    container: "map", center: GAMES[game].center, zoom: GAMES[game].zoom, maxZoom: 12, dragRotate: false, pitchWithRotate: false,
    style: { version: 8, sources: {}, layers: [{ id: "land", type: "background", paint: { "background-color": css("--code-bg") } }] },
    attributionControl: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.on("load", addLayers);
}
function addLayers() {
  map.addImage("truck", arrow(), { pixelRatio: 2 });
  map.addSource("cities", { type: "geojson", data: points([]) });
  map.addSource("players", { type: "geojson", data: points([]) });
  map.addLayer({ id: "city-dots", type: "circle", source: "cities", paint: { "circle-radius": 2.5 } });
  map.addLayer({ id: "cities", type: "symbol", source: "cities", layout: { "text-field": ["get", "name"], "text-size": 12, "text-anchor": "top", "text-offset": [0, 0.4] }, paint: { "text-halo-width": 1.5 } });
  map.addLayer({
    id: "players", type: "symbol", source: "players",
    layout: {
      "icon-image": "truck", "icon-rotate": ["get", "turn"], "icon-rotation-alignment": "map", "icon-allow-overlap": true, "icon-ignore-placement": true,
      "text-field": ["get", "name"], "text-size": 13, "text-anchor": "left", "text-offset": [1.1, 0], "text-optional": true,
    },
    paint: { "text-halo-width": 2 },
  });
  paint();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paint);
  map.on("click", "players", (e) => {
    const p = e.features[0].properties, box = el("div");
    box.append(el("strong", p.name), el("div", p.server), el("div", `${Math.round(p.speed * 2.23694)} mph${p.trailer ? ", with a trailer" : ""}`));
    new maplibregl.Popup({ closeButton: false }).setLngLat(e.features[0].geometry.coordinates).setDOMContent(box).addTo(map);
  });
  map.on("mouseenter", "players", () => (map.getCanvas().style.cursor = "pointer"));
  map.on("mouseleave", "players", () => (map.getCanvas().style.cursor = ""));
  ready = true;
  drawCities();
  drawPlayers();
}

for (const b of document.querySelectorAll("[data-game]")) b.onclick = () => b.dataset.game !== game && pick(b.dataset.game);
pick(game);
setInterval(() => document.hidden || refresh(), REFRESH_MS);
document.addEventListener("visibilitychange", () => document.hidden || refresh());
try {
  startMap();
} catch (err) {
  console.error(err);
  $("map").textContent = "Your browser can't draw the map (it needs WebGL).";
}
