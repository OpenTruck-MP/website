---
title: Measuring sync on bad connections
description: How smooth remote trucks look on LAN, internet, wifi and lossy links. The second sync mode cut the worst speed spike on a lossy link from 48.4 m/s to 2.1 m/s.
date: 2026-10-16
tags: networking, measurements
---

Every player sends their truck's position about ten times a second. Between updates, everyone else's game has to
guess where that truck is. On a LAN that's easy. On wifi, or a long route to the server, updates arrive late, out of
order, or never, and a simple guess makes trucks stutter and jump.

The original sync (mode 1) shows each truck a fixed 150 ms in the past and draws straight lines between updates.
When updates stop, it keeps the truck going straight for up to half a second, and when a late update shows the guess
was wrong, it snaps the truck to the right place.

Mode 2 changes all four of those:

- the delay adapts per player, from 120 to 600 ms, based on how far apart updates arrive and how much that varies;
- between updates the truck follows a curve that uses the velocity the other player sent;
- when updates stop, the truck keeps turning at the rate it was turning, for up to half a second;
- when a guess turns out wrong, the difference fades out over about 0.2 s. Only a jump over 15 m teleports.

## The test

Everything runs on one PC. A scripted player drives a 20 m circle at 12 m/s. A proxy between it and the server adds
delay, jitter, packet loss and lag spikes. A sampler reads where the truck is shown 60 times a second, the way a game
frame would.

A perfect result stays on the circle at exactly 12 m/s. The "worst spike" column is the biggest jump in shown speed
from one frame to the next, so lower is better. "Guessing" is the share of frames where no fresh update had arrived.
Each run lasted 20 to 30 seconds.

| Network (one way) | Mode | Worst spike | Stutters | Snaps | Guessing | Delay |
|---|---|---|---|---|---|---|
| LAN, 1 ms | 1 | 3.8 m/s | 0.2% | 0 | 0% | 150 ms |
| | 2 | 2.4 m/s | 0% | 0 | 0% | 187 ms |
| Internet, 50 ± 15 ms, 1% loss | 1 | 11.4 m/s | 0.8% | 0 | 3.8% | 150 ms |
| | 2 | 2.4 m/s | 0% | 0 | 0% | 231 ms |
| Wifi, 40 ± 40 ms, 3% loss | 1 | 26.8 m/s | 0.9% | 0 | 17% | 150 ms |
| | 2 | 2.6 m/s | 0% | 0 | 0% | 353 ms |
| Bad, 100 ± 50 ms, 5% loss, 350 ms spikes | 1 | 40.6 m/s | 1.3% | 2 | 30% | 150 ms |
| | 2 | 3.7 m/s | 0.1% | 0 | 2.4% | 507 ms |
| Lossy, 50 ± 20 ms, 25% loss | 1 | 48.4 m/s | 1.8% | 2 | 33% | 150 ms |
| | 2 | 2.1 m/s | 0% | 0 | 2.7% | 477 ms |

On a LAN the two modes are close. Everywhere else mode 2 is far smoother, and what it costs is delay: on the bad
links other trucks are shown about half a second in the past. For trucks that's a good trade. A truck half a second
behind is barely noticeable; one that jumps 40 m/s in a frame is.

A few caveats. The 1 to 3 m/s floor in both modes comes from the Python script's own timing, not the sync. A circle
at constant speed is also the easy case, and hard braking still needs measuring. And numbers alone didn't make mode 2
the default: that only happened after driving it on two real PCs.
