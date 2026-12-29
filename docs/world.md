---
title: Weather, traffic and ghosts
nav: Weather, traffic, ghosts
description: Change the weather for everyone, decide who gets AI traffic, and decide who can be driven through.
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

### `ot.time.set(time)` *
Plugins can't change the clock yet. An admin can, with the [`time` command](/docs/admin#world).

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
From now on you decide who's a ghost. Paused players are no longer ghosts by themselves. Use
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

### `ot.zones.create(zone)` *
Areas with a speed cap, ghosting or your own meaning. [How they'll work](/docs/planned#zones).
