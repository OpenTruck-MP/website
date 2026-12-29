// The /competitors page: other ways to drive ATS and ETS2 together, and how opentruck compares. Each fact comes from
// the project's own site or a page about it (`sources`), as of COMPETITORS_CHECKED. Keep it fair: only what a source
// says, "not stated" when it doesn't, nothing about a project we can't point to. Re-check before changing the date.

export const COMPETITORS_CHECKED = "2026-12-25";

export interface Project {
  id: string;
  name: string;
  url?: string;
  summary: string;
  has: string[];   // what it has today
  done: string[];  // what it has done: launches, numbers, history
  sources: { label: string; url: string }[];
  down?: string;   // set when the project's site can't be reached: what we saw and when (shown under its heading)
}

// Comparison table: one row per question, one cell per project, in `columns` order.
// A cell is "y|<text>" (green check), "n|<text>" (red X), "?|<text>" (yellow ?: partly, in progress, or not
// stated anywhere we looked), or plain text for rows that aren't yes/no. "?|" alone means "not stated". The text is
// printed next to the icon, so keep it short.
// One failed visit isn't proof a project has ended: say what we saw, and check again before calling it gone.
const DOWN_ORM = "openroadmp.com refused connections on December 25, 2026. That may be an outage; I'll check again.";
export const columns: { name: string; down?: string }[] = [
  { name: "opentruck" }, { name: "TruckersMP" }, { name: "SCS Convoy" }, { name: "Open Road MP", down: DOWN_ORM },
  { name: "HaulMP" }, { name: "HauloraMP" },
];
const rows: { q: string; cells: string[] }[] = [
  { q: "American Truck Simulator", cells: ["y|Yes: 1.61.3.18 and 1.61.3.1; 1.62.2.2 is being tested", "y|Yes", "y|Yes, built into the game", "y|Yes, one client for both games", "?|Announced, not out yet", "y|Yes, ATS and ATS Arcade servers"] },
  { q: "Euro Truck Simulator 2", cells: ["?|Port written, not run in the game yet", "y|Yes", "y|Yes, built into the game", "y|Yes, one client for both games", "y|Yes", "y|Yes, two Europe servers and Arcade"] },
  { q: "Run your own server", cells: ["y|Yes, Windows or Linux, nobody has to approve it", "n|No, only TruckersMP's servers", "y|Yes, SCS's dedicated server (you don't even need to own the game)", "y|Yes, free server software for Windows and Linux", "?|", "?|Only its own servers are listed; nothing about hosting your own"] },
  { q: "AI traffic", cells: ["?|Off on servers today; shared traffic (everyone sees the same cars) is being tested", "n|No AI vehicles on the roads", "y|Synced between players", "y|Synced: everyone sees the same cars", "?|", "?|"] },
  { q: "Server scripting", cells: ["y|Luau plugins, sandboxed; servers can also send client plugins", "n|No, you can't run a TruckersMP server", "n|No, a config file only", "y|TypeScript scripts for jobs, events, races and menus", "?|", "?|"] },
  { q: "Voice or CB radio", cells: ["n|Not yet", "?|", "y|CB radio, quick chat and text chat", "y|Spatial voice chat and a 40-channel CB radio", "?|An in-game radio app (music); voice not stated", "?|"] },
  { q: "Open source", cells: ["y|GPL v3, client and server", "n|No", "n|No, part of the game", "?|", "?|", "?|"] },
  { q: "Players per server", cells: ["2 real PCs so far; 30+ is the goal", "Thousands", "8 by default, up to 128", "", "", "Up to 1,000"] },
  { q: "Status", cells: ["In development", "Running since 2014 (as ETS2MP)", "In the game since 1.41 (2021)", "Open beta in October 2026; site down on December 25", "ETS2 out", "Servers open since December 1, 2026"] },
];

export type Cell = { icon: "yes" | "no" | "maybe"; label: string; text: string } | { text: string };
const ICON = { y: ["yes", "Yes"], n: ["no", "No"], "?": ["maybe", "Unclear"] } as const;
export const matrix: { q: string; cells: Cell[] }[] = rows.map((r) => ({
  q: r.q,
  cells: r.cells.map((c): Cell => {
    const m = /^([yn?])\|(.*)$/s.exec(c);
    if (!m) return { text: c || "not stated" };
    const [icon, label] = ICON[m[1] as keyof typeof ICON];
    // the icon's alt text is the answer; the text beside it is printed, so phones see it too
    return { icon, label, text: m[2] || "not stated" };
  }),
}));

export const projects: Project[] = [
  {
    id: "truckersmp",
    name: "TruckersMP",
    url: "https://truckersmp.com/",
    summary: "The biggest multiplayer mod for ETS2 and ATS by far, with its own central servers, accounts and rules. There's no AI traffic on its roads.",
    has: [
      "Simulation and Arcade servers for both games, plus regional servers, all run by TruckersMP",
      "Collisions and speed limits on the Simulation servers; ProMods on its servers",
      "Virtual trucking companies (VTCs), events and monthly official convoys",
      "A launcher that updates the mod, usually within hours of an SCS update",
      "Its own anti-cheat (Ray Anti-Cheat, announced November 2026)",
    ],
    done: [
      "Started as ETS2MP; renamed when ATS came out in February 2016",
      "Close to 6 million registered users by the end of 2025",
      "33,000 unique players a day on average in 2025, 50,400 on its busiest day",
      "23.3 million hours played and 7,484 new VTCs in 2025",
    ],
    sources: [
      { label: "truckersmp.com", url: "https://truckersmp.com/" },
      { label: "2025 recap", url: "https://truckersmp.com/blog/341" },
      { label: "Truck Simulator Wiki", url: "https://trucksimulator.wiki.gg/wiki/TruckersMP" },
    ],
  },
  {
    id: "convoy",
    name: "SCS Convoy",
    url: "https://blog.scssoft.com/2021/08/convoy-faq.html",
    summary: "The multiplayer built into both games by SCS Software. You host a session from the game or run SCS's dedicated server, and friends join through Steam.",
    has: [
      "Synced AI traffic, time, weather, paint jobs and cargo",
      "CB radio, quick chat and text chat",
      "A dedicated server you can run without owning the game",
      "8 players by default, up to 128 with config changes on the server and every client",
    ],
    done: [
      "Announced December 2020, released in update 1.41 (July 2021)",
      "Dedicated servers in December 2022; up to 128 players since 1.50",
      "opentruck draws other players through Convoy's own vehicle code (see the About page)",
    ],
    sources: [
      { label: "SCS Convoy FAQ", url: "https://blog.scssoft.com/2021/08/convoy-faq.html" },
      { label: "Dedicated servers", url: "https://blog.scssoft.com/2022/12/convoy-dedicated-servers-support.html" },
      { label: "Truck Simulator Wiki", url: "https://trucksimulator.wiki.gg/wiki/Convoy_(game_mode)" },
    ],
  },
  {
    id: "openroadmp",
    name: "Open Road MP",
    url: "https://openroadmp.com/",
    down: DOWN_ORM,
    summary: "A free multiplayer mod for ETS2 and ATS, in open beta. Of everything here it's the closest to opentruck's idea: servers anyone can run, synced AI traffic and server scripts.",
    has: [
      "One client for both games",
      "Synced AI traffic: everyone sees the same cars",
      "Voice chat with spatial sound and a 40-channel CB radio",
      "Free server software for Windows and Linux; owners set police, traffic, fuel, fatigue and weather",
      "TypeScript scripts for jobs, events, races and menus",
      "Steam Workshop mods, downloaded before you join; servers can require map DLCs",
    ],
    done: [
      "Open beta by October 2026 (needs 10 hours in ETS2 and ATS combined)",
      "Companies with logos and a live map are planned",
    ],
    sources: [
      { label: "Simulatoren-News, October 2026", url: "https://simulatoren-news.com/article/8857-ets2-new-free-multiplayer-with-ai-traffic-and-custom-cb-radio/" },
    ],
  },
  {
    id: "haulmp",
    name: "HaulMP",
    url: "https://haulmp.com/",
    summary: "A multiplayer mod for ETS2, with ATS announced, built around an in-game tablet and company tools.",
    has: [
      "An in-game tablet (Tab) with fourteen apps: map, messages, radio, Spotify and YouTube, an app store",
      "Companies with a roster, a wage split, group drives on a calendar and a load board",
      "A launcher and Steam sign-in",
    ],
    done: [
      "ETS2 version out; ATS version listed as coming soon",
    ],
    sources: [
      { label: "haulmp.com", url: "https://haulmp.com/" },
      { label: "Truck Simulator Wiki", url: "https://trucksimulator.wiki.gg/wiki/HaulMP" },
    ],
  },
  {
    id: "hauloramp",
    name: "HauloraMP",
    url: "https://hauloramp.net/",
    summary: "A multiplayer platform for ETS2 and ATS with its own servers and launcher, and the same game for everyone.",
    has: [
      "Its own servers: two 1,000-slot ETS2 servers, an ATS server, and Arcade servers for both",
      "Its own launcher; your Steam login creates the account",
      "Patreon supporters get a badge, a name colour and no AFK kick",
    ],
    done: [
      "Went through research, a two-truck prototype and a closed test (launcher, trailers, chat, server time and weather)",
      "Opened its ETS2 and ATS servers on December 1, 2026",
      "186 registered drivers and 335,223 km driven, per its site in late December 2026",
    ],
    sources: [
      { label: "hauloramp.net", url: "https://hauloramp.net/" },
    ],
  },
];

// What opentruck does differently, in plain words (shown above the table).
export const ours: string[] = [
  "You run the server, on your own PC or a Linux box, and nobody has to approve it.",
  "The client and the server are GPL v3.",
  "Server owners script it in Luau, and a server can send players client plugins after they agree.",
  "AI traffic is off on servers today; shared traffic, where every player sees the same cars, is being tested.",
  "It's the smallest of these: still in development, with two real PCs so far.",
];
