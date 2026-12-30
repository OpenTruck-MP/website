// Facts shown on the site. The pages and their JSON-LD are both built from these, so they never disagree.
// Keep them true: "works" means seen working in the game (docs/README status table). `checked` (the date of that test)
// isn't shown; it only orders the home page list.

export const PROGRESS_UPDATED = "2026-12-29";

export type State = "works" | "testing" | "planned";
export interface Row { feature: string; state: State; note: string; checked?: string }
export interface Group { id: string; title: string; rows: Row[] }

export const STATE_LABEL: Record<State, string> = { works: "works", testing: "in progress", planned: "planned" };

export const progress: Group[] = [
  {
    id: "driving",
    title: "Driving together",
    rows: [
      { feature: "Other players show up in their own truck, with their paint, wheels, accessories, trailer and cargo", state: "works", note: "two PCs", checked: "2026-10-16" },
      { feature: "Remote trucks are the game's convoy vehicles, so you can bump and push them", state: "works", note: "two PCs", checked: "2026-10-14" },
      { feature: "Headlights and blinkers on remote trucks", state: "works", note: "two PCs", checked: "2026-10-11" },
      { feature: "Smoothing that holds up on lossy connections (sync mode 2)", state: "works", note: "the default now; numbers in the dev log", checked: "2026-10-16" },
      { feature: "A player who pauses turns into a ghost until they come back", state: "works", note: "server rule, on the test server", checked: "2026-10-16" },
      { feature: "Horn and engine sound on remote trucks", state: "planned", note: "the horn state already arrives, nothing plays it yet" },
      { feature: "30+ players on one server", state: "planned", note: "designed, not built" },
    ],
  },
  {
    id: "world",
    title: "The shared world",
    rows: [
      { feature: "Time of day comes from the server", state: "works", note: "a PC set 6.7 h off was pulled back in 0.8 s", checked: "2026-10-11" },
      { feature: "Weather comes from the server", state: "works", note: "both PCs started raining together", checked: "2026-10-11" },
      { feature: "Server jobs, shown to everyone as [SERVER JOB]", state: "works", note: "local test server", checked: "2026-10-13" },
      { feature: "Props, working lamps and beacons, saved on the server", state: "works", note: "props can be solid", checked: "2026-10-16" },
      { feature: "Fatigue and mandatory break switches", state: "works", note: "a server-wide sleep rule is planned", checked: "2026-10-16" },
      { feature: "AI traffic switched off on servers", state: "works", note: "two PCs; offline play keeps the game's traffic", checked: "2026-10-14" },
      { feature: "Shared AI traffic: everyone sees the same cars, and cars hand over between players", state: "testing", note: "in game with scripted players (102 cars handed over, no faults); two real PCs next" },
      { feature: "Speed limits, server-wide and per zone", state: "works", note: "in game, comes with the next release", checked: "2026-12-29" },
      { feature: "Server rules for fuel and fines", state: "works", note: "in game, comes with the next release", checked: "2026-12-29" },
      { feature: "Zones on the world map and the minimap", state: "works", note: "in game, comes with the next release", checked: "2026-12-29" },
    ],
  },
  {
    id: "server",
    title: "Running a server",
    rows: [
      { feature: "Server program for Windows or Linux, UDP port 42870", state: "works", note: "the live test server runs on Linux", checked: "2026-12-12" },
      { feature: "Chat with /commands and mute", state: "works", note: "two PCs, live server", checked: "2026-10-16" },
      { feature: "Server plugins in Luau", state: "works", note: "test server", checked: "2026-10-16" },
      { feature: "Client plugins sent by the server, after the player agrees", state: "works", note: "in game", checked: "2026-10-16" },
      { feature: "Servers with a password", state: "testing", note: "tested with real servers, not in the game yet" },
      { feature: "Join with only a domain, through an SRV record", state: "testing", note: "tested with real servers, not in the game yet" },
      { feature: "Kick, ban, roles and player keys", state: "testing", note: "tested offline only" },
    ],
  },
  {
    id: "client",
    title: "The client",
    rows: [
      { feature: "F2 overlay: server list, players, settings", state: "works", note: "in game", checked: "2026-10-14" },
      { feature: "Name tags above remote trucks, coloured by role", state: "works", note: "in game", checked: "2026-10-14" },
      { feature: "ATS 1.62.3.2, the current Steam build", state: "works", note: "two PCs, trucks, trailers and traffic synced; remote horn not checked yet", checked: "2026-12-28" },
      { feature: "ATS 1.61.3.18 and 1.61.3.1", state: "works", note: "other builds: game features stay off", checked: "2026-10-16" },
      { feature: "ATS 1.62.2.2", state: "testing", note: "joins a server, syncs time and weather, spawns trucks; trailers and a second player not tried yet" },
      { feature: "Euro Truck Simulator 2 (1.61.1.9)", state: "testing", note: "one build for both games; not run in ETS2 yet" },
      { feature: "Signed self-updates", state: "testing", note: "tested offline only" },
    ],
  },
];

export const counts = (() => {
  const c: Record<State, number> = { works: 0, testing: 0, planned: 0 };
  for (const g of progress) for (const r of g.rows) c[r.state]++;
  return c;
})();

export const worksNow = progress.flatMap((g) => g.rows.filter((r) => r.state === "works"))
  .sort((a, b) => (b.checked ?? "").localeCompare(a.checked ?? ""));

// One line each, for llms.txt.
export const facts: { k: string; v: string }[] = [
  { k: "What", v: "multiplayer mod you host yourself" },
  { k: "Game", v: "American Truck Simulator, Windows x64" },
  { k: "License", v: "GNU GPL v3.0" },
  { k: "Server plugins", v: "Luau" },
  { k: "Status", v: "in development" },
];

export const faq: { q: string; a: string; link?: { label: string; url: string } }[] = [
  { q: "Is this TruckersMP?", a: "No. It's a separate client and server, written from scratch, and it doesn't use TruckersMP's servers, accounts or files. SCS Software has nothing to do with it either." },
  { q: "Is this the old OTMP project?", a: "No. OpenTruck MultiPlayer (OTMP) was a separate open-source ETS2 mod from 2014 that is no longer developed. opentruck isn't connected to it and doesn't use its code, but respect to them for trying this back then.", link: { label: "OTMP on GitHub", url: "https://github.com/otmp" } },
  { q: "How many people can play on one server?", a: "So far I've only had two real PCs on a server, plus a few scripted players that drive in circles. I don't know yet how it holds up with ten real people. 30 or more is the goal, and right now that's a design, not code." },
  { q: "Which version of ATS do I need?", a: "1.62.3.2, which is what Steam has now. 1.61.3.18 and 1.61.3.1 work too. The client reads game memory at fixed addresses, so every ATS update breaks it until I add the new build. On a build it doesn't recognise, it leaves the game alone." },
  { q: "What about Euro Truck Simulator 2?", a: "It's ported but untested. ETS2 runs on the same engine, so one client and one server build cover both games, and a server only takes players from its own game. I haven't run it in ETS2 yet, so until I do it doesn't count as working." },
];
