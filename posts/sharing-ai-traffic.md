---
title: Shared AI traffic, and the crash on the first try
description: Every ATS player gets different random AI traffic. The plan is for one player to own the cars and everyone else to draw them. The first in-game test crashed the game.
date: 2026-10-18
updated: 2026-10-19
tags: ai traffic
---

Update, 19 October: the crash is fixed. Shared cars now go through convoy's own path for AI vehicles (the second
option at the end of this post), and the plan moved past a single owner. Every player's game sends the cars near
them, and when players split up, cars get handed to whoever is closer and keep driving.

AI traffic is the part of a shared world I haven't solved yet. Each player's game spawns its own cars, so two
players on the same road see different traffic, and one of them can crash into a car the other can't see. For now,
opentruck switches AI traffic off while you're on a server. I just tried the first version of shared traffic in the
game, and it crashed.

You can't fix this by giving everyone the same random seed. The traffic code seeds itself from the clock and also
draws from the C runtime's `rand()`, so two games never make the same choices. Each game has to be told which cars
exist.

The plan for that:

1. The server picks one player as the traffic owner. Their game spawns AI traffic normally.
2. The owner sends each car's model, position and lights to the server, which passes them on.
3. Everyone else keeps their own traffic off and draws the owner's cars, through the same convoy-vehicle code that
   draws other players' trucks.

Each receiving game only draws the 24 nearest cars within 400 m, shown 200 ms behind the owner so the motion can be
smoothed. Later the ownership could be split, so each player owns the cars near them. The game's own convoy mode
works that way. One owner comes first.

Where it stands: traffic off on a server works on two PCs. The owner side works too; it sent 45
real cars to a test receiver. There's also a server setting that gives you your own traffic back while nobody else
is within 1500 m, which has passed with scripted players but not in the game.

## The crash

The first real test used a scripted owner with five cars. All five appeared in my game, and within one frame ATS
crashed.

The code that draws other players assumes every vehicle has a truck chassis and reads a few truck-only fields from
it. An AI car's chassis is a plain car chassis, so that read pointed at nothing.

There are two ways out. I can wrap each AI car's chassis in a stand-in that has the truck fields the drawing code
wants. Or I can use the path the game's convoy mode uses for its own AI vehicles, which already handles car chassis.
I haven't picked one yet. Until one of them works, drawing shared traffic is off by default so testers can't hit the
same crash. This post will get an update when it's fixed.
