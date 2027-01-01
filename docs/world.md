---
title: Weather, time, traffic and ghosts
nav: Weather, time, traffic, ghosts
description: Change the weather and the time for everyone, decide who gets AI traffic, and decide who can be driven through.
---

## Weather

### `ot.weather.get()`
`{ rain, secondsLeft }`: whether it rains, and how long until the server rolls again.

### `ot.weather.set(rain, minutes)`
Changes it for everyone now. Without `minutes`, it lasts as long as the server would have picked. Minutes are real ones.

### `ot.onWeatherRoll(handler)`
The server is about to roll new weather. You get `{ rain, minutes }`. Return nothing to keep it, `true` or `false` to
pick, or your own `{ rain, minutes }`.

```luau
local ot = require("@opentruck")

-- never two rainy spells in a row
ot.onWeatherRoll(function(roll)
    if ot.weather.get().rain and roll.rain then
        return false
    end
    return nil
end)
```

## Time

Everyone on the server has the same time of day.

### `ot.time.get()`
`{ hour, minute, seconds, rate }`. `seconds` counts from midnight, and `rate` is how many game seconds go by in a real one.
It's `nil` until somebody set the time or the first player joined.

### `ot.time.set(hour, minute)`
Changes it for everyone now. `ot.time.set(6, 30)` is half past six in the morning.

### `ot.time.setRate(rate)`
How fast time goes, until the server restarts. 20 is the game's own speed on open roads, and 100 is the most.

```luau
local ot = require("@opentruck")

-- short nights: from 22:00 to 5:00 time goes five times as fast
ot.every(5, function()
    local now = ot.time.get()
    if now then
        local night = now.hour >= 22 or now.hour < 5
        ot.time.setRate(if night then 100 else 20)
    end
end)
```

## Taking over

Traffic and ghosts each have a rule built into the server. A plugin can take one over and make its own decisions. Only
one plugin can have each at a time, so `takeOver` returns `false` if another one was first. When your plugin unloads,
the server's own rule comes back.

## Traffic

### `ot.traffic.takeOver()`
From now on you decide who gets AI cars. Everyone starts at `"off"` until you call
[`p:setTraffic`](/docs/player#p-settraffic).

```luau
local ot = require("@opentruck")

-- AI cars for anyone who is alone on the server
if ot.traffic.takeOver() then
    ot.every(5, function()
        local players = ot.players()
        for _, p in players do
            p:setTraffic(if #players == 1 then "local" else "off")
        end
    end)
end
```

These are each player's own cars. Nobody else can see them, so don't give them to two players who are near each other.

### `ot.traffic.release()`
Gives the decision back to the server.

### `ot.traffic.owner()`
The id of the plugin that has it, or empty.

### `ot.traffic.native()`
What the server was started with in [`--traffic`](/docs/server-options#option-traffic).

## Ghosts

Other players drive through a ghost, and it drives through them. Someone who stops being a ghost while overlapping
another truck stays one until they're apart.

### `ot.ghost.takeOver()`
From now on you decide who's a ghost. Paused players are no longer ghosts by themselves. Players in a ghost zone still
are, [the host's](/docs/admin#zones) or [a plugin's](#ghost-zones). Use [`p:setGhost`](/docs/player#p-setghost).

```luau
local ot = require("@opentruck")

-- everyone is a ghost within 300 m of the Port of San Francisco
local PORT = { x = -114772, z = -8411 }

if ot.ghost.takeOver() then
    ot.onPositions(function(players)
        for _, p in players do
            local metres = math.sqrt((p.x - PORT.x) ^ 2 + (p.z - PORT.z) ^ 2)
            p:setGhost(p.paused or metres < 300)
        end
    end)
end
```

### `ot.ghost.release()`
Goes back to the normal rule, where paused players are ghosts.

### `ot.ghost.owner()`
The id of the plugin that has it, or empty.

## Rules

Game settings that are the same for everyone, like in an event where nobody needs to refuel. The mod can't follow these yet, the
server only sends them.

### `ot.rules.set(rule, value)`
Sets one for everyone, whatever the host chose. `nil` takes yours back, and so does unloading your plugin. Returns `false` if another
plugin has set that rule.

| Rule | Value |
|---|---|
| `fatigue`, `fines`, `fuel` | `true` or `false` |
| `speedLimit` | 20 to 200 km/h, or `false` for no limiter |
| `trafficDensity` | 0 to 10 |

```luau
local ot = require("@opentruck")

ot.onCommand("race", function()
    ot.rules.set("speedLimit", false)
    ot.rules.set("fuel", false)
end)

ot.onCommand("raceover", function()
    ot.rules.set("speedLimit", nil)
    ot.rules.set("fuel", nil)
end)
```

### `ot.rules.get(rule)`
What it is now, from you, another plugin or the host. `nil` means every player has their own.

## Zones

A zone is an area on the map. The server watches it and tells your plugin who drives in and out. Only your plugin sees
its zones, and they're gone when it unloads. A zone can make players [ghosts](#ghost-zones) or [limit their speed](#speed-limits).
Server owners can make [zones without a plugin](/docs/admin#zones), but plugins don't see those.

### `ot.zones.create(zone)`
Makes one. `id` is your own name for it, `shape` is where it is, and `data` is anything you want back in the events.
Returns `false` and why if you already have a zone with that `id`. Up to 1000 per plugin.

```luau
local ot = require("@opentruck")

ot.zones.create({
    id = "port",
    shape = { circle = { x = -114772, z = -8411, r = 300 } },
    data = { title = "the Port of San Francisco" },
})

ot.onZoneEnter(function(p, zone)
    p:send(`Welcome to {zone.data.title}`)
end)
```

A zone counts at any height, so a road on a bridge above it is inside too. See
[`ot.onZoneEnter`](/docs/server-api#ot-onzoneenter) and [`ot.onZoneExit`](/docs/server-api#ot-onzoneexit).

### Shapes
`circle` has a middle and `r`, the radius in metres. `polygon` is a list of 3 to 100 corners, in the order you'd walk around
the area. Use it for a yard or a stretch of road that a circle doesn't fit.

```luau
local ot = require("@opentruck")

ot.zones.create({
    id = "yard",
    shape = {
        polygon = {
            { x = 1000, z = 2000 },
            { x = 1200, z = 2000 },
            { x = 1200, z = 2080 },
            { x = 1000, z = 2150 },
        },
    },
})
```

### Ghost zones
With `effects = { ghost = true }` everyone in the zone is a [ghost](#ghosts), so nobody gets rammed at a busy depot. You
don't need `ot.ghost.takeOver()` for it. If a player is in two zones, one ghost zone is enough. `p.ghost` in an
`ot.onZoneEnter` handler can still be the old value, it changes about a tenth of a second later.

```luau
local ot = require("@opentruck")

ot.zones.create({
    id = "depot",
    shape = { circle = { x = -114772, z = -8411, r = 150 } },
    effects = { ghost = true },
})

ot.onCommand("solid", function()
    ot.zones.update("depot", { effects = { ghost = false } })
end)
```

### Speed limits
With `effects = { speedLimit = 50 }` trucks can't go faster than that in the zone, in km/h, from 20 to 200. The game's own speed limiter
does it, so a truck that comes in too fast slows down by itself. Where zones overlap, the lowest limit counts, and it can't go above
the server's own [`speedLimit`](#ot-rules-set). Players need the next version of the mod for it.

```luau
local ot = require("@opentruck")

ot.zones.create({
    id = "downtown",
    shape = { circle = { x = 1234, z = -5678, r = 400 } },
    effects = { speedLimit = 50 },
})
```

### Labels
With `effects = { label = "Dallas City" }` players see the name at the top of their screen when they drive in. The zone's speed limit is
shown next to it, and "no collisions" if it's a ghost zone. A label can have up to 48 letters, fewer if some of them have accents.
In more than one zone they see the label of the smallest one. Players need the next version of the mod for it.

### `ot.zones.update(id, changes)`
Moves it, resizes it or changes its `effects` or `data`. Give only what changes.

### `ot.zones.remove(id)`
Takes it away. Players inside don't get an exit event.

### `ot.zones.get(id)`
One of your zones, or `nil`.

### `ot.zones.list()`
All of them.

### `ot.zones.players(id)`
Who's in it right now.
