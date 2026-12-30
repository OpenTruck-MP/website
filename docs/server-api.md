---
title: Server basics and events
nav: Basics and events
description: Timers, logging, chat, commands and every event in the opentruck server plugin API.
---

Every server plugin starts with this line, and every sample on these pages expects it:

```luau
local ot = require("@opentruck")
```

Positions are in game metres, with `y` as the height. Speeds are in metres per second.

## Players and messages

### `ot.players()`
A list of everyone online. See [Player](/docs/player).

```luau
local ot = require("@opentruck")

for _, p in ot.players() do
    ot.log(p.name, p.x, p.z)
end
```

### `ot.player(id)`
The player with that id, or `nil`.

### `ot.say(text)`
A server message in everyone's chat, up to 200 bytes.

### `ot.broadcast(text)`
A plain line to everyone, up to 200 bytes. For one player, use [`p:send`](/docs/player#p-send).

### `ot.log(...)`
Writes to the server log with your plugin's name in front.

## Timers

### `ot.after(seconds, fn)`
Runs `fn` once. Returns a timer id.

### `ot.every(seconds, fn)`
Runs `fn` again and again, at most every 0.1 seconds. Returns a timer id.

### `ot.cancel(timer)`
Stops a timer. `false` if it had already finished.

### `ot.now()`
Seconds since the server started.

## Chat and commands

### `ot.onCommand(name, handler, help)`
Adds `/name` to the chat. The handler gets the player and the rest of the line as text. `help` shows up in `/help`.

```luau
local ot = require("@opentruck")

ot.onCommand("dice", function(p, args)
    local sides = math.clamp(tonumber(args) or 6, 2, 100)
    ot.say(`{p.name} rolled {math.random(1, sides)}`)
end, "[sides] - roll a die")
```

Names can have letters, digits, `_` and `-`. Your command wins over a built-in one with the same name. If two plugins
want the same name, the plugin whose id comes first in the alphabet gets it.

### `ot.onChat(handler)`
Runs for every chat line that isn't a command. Return `false` to drop it, text to send that instead, or nothing to let
it through.

```luau
local ot = require("@opentruck")

ot.onChat(function(p, text)
    if string.find(string.lower(text), "discord.gg", 1, true) then
        p:send("No invites please.")
        return false
    end
    return nil
end)
```

## Players coming and going

### `ot.onJoinRequest(handler)`
Somebody wants to join. You get `{ name, ip, port }`. Return a reason to refuse them, and they see it. Return nothing to
let them in. If your handler has an error, they're refused.

```luau
local ot = require("@opentruck")

local FRIENDS = { Nora = true, Deke = true }

ot.onJoinRequest(function(request)
    if not FRIENDS[request.name] then
        return "This server is for friends only"
    end
    return nil
end)
```

Anyone can type any name, so this keeps out strangers but not somebody who knows a friend's name.

### `ot.onPlayerJoin(handler)`
A player is in. Their `key` and `role` are there already, unless the server runs with `--auth optional`. Then they arrive
about a second later, so wait a moment with [`ot.after`](#ot-after) if you need those.

### `ot.onPlayerLeave(handler)`
Gives you the player and why: `"left"`, `"timeout"`, `"replaced"`, `"shutdown"`, `"kicked"` or `"banned"`.

## While they drive

### `ot.onPositions(handler)`
Twice a second, with a list of everyone who has a position. Use this for anything that follows where people are.

```luau
local ot = require("@opentruck")

local LIMIT = 105 / 3.6 -- km/h to m/s
local warned: { [number]: number } = {}

ot.onPositions(function(players)
    for _, p in players do
        if p.speed > LIMIT and ot.now() - (warned[p.id] or -60) > 60 then
            warned[p.id] = ot.now()
            p:send("Slow down, the limit here is 105 km/h.")
        end
    end
end)
```

### `ot.onPause(handler)`
A player paused their game.

### `ot.onResume(handler)`
They're back.

### `ot.onContact(handler)`
Two players' trucks or trailers touched. You get both players and `{ ghosted, closing, part, otherPart }`. `closing` is
how fast they came together, and the parts are `"truck"` or `"trailer"`. The first player is the one who drove into the
other.

It's worked out from positions ten times a second, so a quick scrape can be missed. This has only been tried with
scripted players.

### `ot.beforeContact(metres, handler)`
Runs when a player is about to hit another one: closer than `metres`, on course to collide, and not slowing down. Up to
500 metres. Passing in the next lane doesn't count.

```luau
local ot = require("@opentruck")

ot.beforeContact(60, function(p, other, warning)
    p:send(`Brake! {other.name} is {math.floor(warning.gap)} m ahead.`)
end)
```

The third argument has `gap`, `closing`, `seconds`, `throttle`, `part`, `otherPart` and `ghosted`. Also only tried with
scripted players.

### `ot.onZoneEnter(handler)`
A player drove into one of your [zones](/docs/world#zones), or was in it when you made it. You get the player and the
zone. The server checks ten times a second, and driving straight through a small zone between two checks still counts.

### `ot.onZoneExit(handler)`
They left it, 2 metres past the edge so parking on the line doesn't set it off over and over. Leaving the server counts
too, and `p.online` is false then.

## Your plugin

### `ot.onLoad(handler)`
After your file has run.

### `ot.onUnload(handler)`
Before the plugin is unloaded or reloaded, and when the server stops. It doesn't run if the plugin was stopped for errors.

### `ot.onShutdown(handler)`
The server is stopping, and everyone is still online. `ot.onUnload` comes after it. Neither of them runs if the server
crashes or gets killed, so don't wait until then to save something important.

```luau
local ot = require("@opentruck")

ot.onShutdown(function()
    ot.say("The server is restarting, see you in a minute!")
end)
```

### `ot.onPluginShutdown(handler)`
A plugin is about to unload or reload. You get `self` and `id`: `self` is `true` if it's your own plugin, and `id` is the
one that goes. A plugin that's stopped for errors doesn't hear about itself.

### `ot.onTick(handler)`
Ten times a second, with the seconds since the last one. A timer is usually enough.

### `ot.plugin`
Your `id`, `name` and `version` from `plugin.toml`.

### `ot.api`
The API version the server runs.

## Messages to your client side

These need a [client side](/docs/client-plugins) with the `net` permission.

### `ot.net.send(p, msg)`
Sends a value to your plugin in that player's game. Text, numbers, true/false and tables of those, up to 1000 bytes. It
arrives, and in order. Returns `false` and a reason if it can't be sent, for example after more than 20 a second.

### `ot.net.broadcast(msg)`
The same, to everyone. Returns how many players it went to.

### `ot.onClientMessage(handler)`
Your client side sent something. Check all of it before you use it. [Why](/docs/client-plugins#dont-trust-the-client).

## Planned events

### `ot.onJobDeliver(handler)` *
A player delivered a job. See [job events](/docs/planned#job-events).

### `ot.onDamage(handler)` *
A player's truck took damage. See [truck events](/docs/planned#truck-events).
