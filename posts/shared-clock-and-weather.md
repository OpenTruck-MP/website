---
title: Same time, same weather
description: Two players on one road, one at noon in sunshine, the other at night in the rain. On an opentruck server the server owns the clock and the weather instead.
date: 2026-10-12
tags: world sync, weather
---

In single player, ATS keeps its own clock and rolls its own weather. Put two players on one server without fixing
that, and one of them is driving at noon in sunshine while the other is on the same road at night in the rain.
Meeting at a truck stop "at 18:00" means nothing.

On an opentruck server, the server owns both.

## Time

The server keeps the time of day and sends it out. Each client compares it with the game clock and moves the game
clock to match. Only the time of day is synced. Your day counter stays your own, so joining a server doesn't touch
your save's progress.

To test it, I set one PC 6.7 game hours off and joined. It snapped back in 0.8 seconds. In a second run the main PC
went from 21:09 to 12:47 the moment it joined, and after that the two PCs agreed to within about a game second.

## Weather

The weather was more interesting, because ATS decides it with random rolls on each machine. Now the server makes
the roll and sends the result, and every client applies the same weather and the same sky keyframes. In the test
both PCs started raining together at about 1:06 PM game time.

Server owners can change how the weather behaves with a plugin. The `storm` example forces a 10-minute storm at the
top of every real-world hour and refuses to roll rain twice in a row.

Road events, the roadworks and crashes on the map, are the piece still missing. Reading them out of one game and
recreating them in another works in a quick test. Sending them to every player hasn't been written yet.
