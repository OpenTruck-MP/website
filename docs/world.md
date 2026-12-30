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
From now on you decide who's a ghost. Paused players are no longer ghosts by themselves. Players in one of the host's
[ghost zones](/docs/admin#zones) still are. Use
[`p:setGhost`](/docs/player#p-setghost).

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

## Zones

A zone is a circle on the map. The server watches it and tells your plugin who drives in and out. Only your plugin sees
its zones, and they're gone when it unloads. Speed caps and other built-in effects are [planned](/docs/planned#zone-effects).
Server owners can make [zones without a plugin](/docs/admin#zones), but plugins don't see those.

### `ot.zones.create(zone)`
Makes one. `id` is your own name for it, `r` is the radius in metres, and `data` is anything you want back in the events.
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

The circle counts at any height, so a road on a bridge above it is inside too. See
[`ot.onZoneEnter`](/docs/server-api#ot-onzoneenter) and [`ot.onZoneExit`](/docs/server-api#ot-onzoneexit).

### `ot.zones.update(id, changes)`
Moves it, resizes it or changes its `data`. Give only what changes.

### `ot.zones.remove(id)`
Takes it away. Players inside don't get an exit event.

### `ot.zones.get(id)`
One of your zones, or `nil`.

### `ot.zones.list()`
All of them.

### `ot.zones.players(id)`
Who's in it right now.
