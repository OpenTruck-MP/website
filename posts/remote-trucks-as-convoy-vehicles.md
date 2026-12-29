---
title: Other players are convoy vehicles now
description: Other players in opentruck are now drawn by the game's own convoy code, so they're solid, can be pushed, and their lights work.
date: 2026-10-14
updated: 2026-10-16
tags: vehicles, multiplayer
---

Other players in opentruck are now the game's own convoy vehicles. You can bump them and push them,
their lights work, and each one is built from the parts that player is actually driving.

The first version drew a copy of a truck and moved it every frame. It looked right. The game just
didn't treat it as a vehicle, so you drove straight through it.

ATS ships with convoy mode, and the code behind it already knows how to show someone else's truck. It takes a
position, smooths it, and when two trucks touch it lets physics take over for a moment before easing back to the
network position. opentruck now feeds its own players into that code. The copy-based version is still there as a
fallback.

## Building the right truck

A truck in ATS is a list of parts: chassis, cab, engine, paint job, wheels, lights, accessories. When you join, your
client sends that list once, and every other client builds your truck from it. Paint colours and wheel offsets come
through, and the trailer and its cargo travel the same way. Trailers behind convoy-vehicle trucks have been
confirmed on two PCs.

Lights are a single number in the game, with one bit each for low beam, high beam, blinkers, brakes and beacons.
That number goes out with every position update and the remote truck switches the same bits on, so its blinkers
tick at the game's own rate.

## Paused players

Solid trucks caused a new problem straight away. Pause the game on a busy road and you leave a parked truck in
everyone's way. A server rule now turns paused players into ghosts. They stay visible, everyone else
drives through them, and they become solid again when they unpause. Trucks that spawn on top of each other get the
same treatment for a moment.

All of this has been tried with the scripted fake player and then with two real PCs. Nobody has tried a
full server of real players yet.
