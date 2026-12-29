---
title: Starting opentruck
description: opentruck is a multiplayer mod for American Truck Simulator that you host yourself. What it is, how it gets into the game, and what worked after the first day.
date: 2026-10-11
updated: 2026-12-25
tags: announcement
---

opentruck is a multiplayer mod for American Truck Simulator. You run a server, your friends point their game at it,
and you drive the same map together. The client and the server are both GPL v3. This dev log is where progress goes.

There are two existing ways to drive ATS with other people. The game's convoy mode is built in and works, but its
rules are fixed. TruckersMP is big and public, and you play on their servers by their rules. opentruck is meant for
the case in between: a group of friends or a VTC running their own server and deciding things like the weather, the
time of day, and whether there's AI traffic.

## Getting into the game

ATS can load plugins through its telemetry SDK. It's meant for dashboards, motion rigs and trip loggers, and the
game shows a warning on start-up when one is installed. opentruck's client is one of those plugins.

The plugin does almost nothing on its own. It loads a second DLL, the core, which holds all the multiplayer code,
and reloads it whenever a new build lands in its folder. A new core is live within half a second, without
restarting ATS. That makes the edit-build-test loop fast, and it means updates for players won't need a restart
either. If the core crashes, the plugin turns it off and the game carries on.

## Day one

The first day went into two questions: can I put a second truck on the road, and can two games talk to each other.
By the evening:

- a copy of my truck drove next to me, with rolling and steering wheels and a shadow;
- a cloned trailer followed behind it, including multi-part trailers;
- a small relay server passed join, leave, timeout and position messages between clients, ten times a second;
- a Python script pretending to be a second player drove circles around me;
- two PCs could each see the other's actual truck, trailer and cargo.

The fake player is the most useful thing on that list. Almost every network feature gets tried against it first,
on one PC, before it goes anywhere near the second one.

No download yet. If you want to help test, ask on the [Discord](https://discord.gg/DreXjtKJt3).
ATS only, too: ETS2 runs on the same engine, so a lot of this should carry over, but that's a long
way off.

Update, 25 December: that came sooner than I thought. ETS2 is ported (one build for both games) but hasn't been run
in ETS2 yet. The [progress page](/progress) has where it stands.
