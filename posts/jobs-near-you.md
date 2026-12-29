---
title: Server jobs that start near you
description: The job board used to post the same San Francisco and Los Angeles contracts to everyone. Now it knows where all 2011 companies on the map are and picks contracts that start near a player.
date: 2026-10-19
tags: jobs, server plugins
---

Server jobs now start near the people driving. Until today the job board plugin had six contracts written into it,
all between the Port of San Francisco and the Port of Los Angeles, so a player in Arizona had to drive to California
to take one. The board now picks a company close to an online player, a cargo that company actually ships, and a
company 150 to 900 km away that accepts it.

Each game sends its truck position to the server about twenty times a second, so player positions were easy.
Company positions were missing. They're part of the map, which only the game loads, and ATS has no "you are in
Phoenix" value to fall back on either: the game only names cities for the job you're on.

## Dumping the map

The client has a `job where` command that walks the game's company list and finds the ones nearest your truck. I
turned that into `job dump`, which writes every company with its city and map position to a text file.

A company only exists in your game if you own the map DLC it's on. My main PC has the base map plus the free Nevada
and Arizona DLCs: 357 companies in 51 cities. The second test PC has the map DLCs, and its dump came back with 2011
companies in 266 cities. 263 of those companies are in Texas.

A small tool merges the two dumps into one table. Anything the small install also has counts as base game, and
everything else is tagged with the DLC its city belongs to. It also adds what each company sends and accepts, taken
from the game's own definition files. Cargo from cargo-pack DLCs is left out, so a job built from the table only
needs the cities' map DLCs. The table ships with the server, about 260 KB of text.

## Picking a contract

For each new contract the job board:

1. picks a random online player who has sent a position;
2. takes one of the 8 companies nearest to them;
3. picks a cargo that company sends;
4. looks for a company in another city that accepts that cargo, 150 to 900 km away.

Distances are straight lines on the map, converted to road kilometres with a factor of 0.024 km per map metre. That
factor comes from comparing the game's real job distances out of San Francisco with the straight-line distances to
the same companies. It's a rough number, but it's only used to decide whether a trip is too short or too long.

A scripted test player parked in Phoenix got three contracts: clothes to Clifton, empty pallets to Flagstaff and
moving containers to Show Low, all from Phoenix companies. With no players online, or no table, the board falls back
to the old San Francisco and Los Angeles runs.

That test was a scripted player on a test server. Nobody has taken one of these contracts in the game yet. Server
jobs also still reuse one of the company's existing offers in the freight market, so a job can show the previous
offer's trailer picture until I write the whole offer myself.

There's also a `/depot` chat command that lists the companies nearest to you. From Dallas it shows two Dallas
companies right next to you and one in Tyler, each marked as needing the Texas DLC.

## Texas and the other DLC maps

The board only uses base-game companies for now. The server doesn't know which map DLCs each player owns, and a
player without Texas can't take a job that starts in Dallas. Their client skips it, so nothing breaks, but the job
is useless to them. My plan is for each client to report its map DLCs when it joins, so the board can post Texas
jobs to people who have Texas.

For anyone running their own server, plugins can use the same table: `ot.jobs.nearest(x, z)` returns the closest
companies to a point, `ot.jobs.companies()` lists them all, and `ot.jobs.cargo(company)` says what a company sends
and accepts.
