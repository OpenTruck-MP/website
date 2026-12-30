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

### `ot.onFine(handler)`
A player was fined with [`p:fine`](/docs/player#p-fine), by your plugin or another one. You get the player and a
table with `amount`, `paid`, `reason` and `by`, the id of the plugin. Fines from the game itself aren't in here yet.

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

## Other plugins

Plugins can't see each other's variables, but they can ask each other things. A plugin decides what the others may use.

### `ot.plugins.provide(name, fn)`
Lets other plugins call `fn`. The first argument it gets is the id of the plugin that calls.

```luau levels/server/main.luau
local ot = require("@opentruck")

ot.plugins.provide("addPoints", function(from: string, p: ot.Player, points: number)
    local mine = ot.store.player(p)
    local total = (mine.get("points") or 0) + points
    mine.set("points", total)
    return total
end)
```

### `ot.plugins.call(plugin, name, ...)`
Calls it from another plugin. Returns `true` and what the function returned, or `false` and why: the plugin isn't running, it
has no such function, or the function had an error.

```luau
local ot = require("@opentruck")

ot.onCommand("honk", function(p)
    local ok, total = ot.plugins.call("levels", "addPoints", p, 5)
    p:send(if ok then `You have {total} points.` else `No points today: {total}`)
end)
```

An error in there doesn't count against the plugin you called. The time it takes counts as yours. It can't call you back while
you wait for it.

### `ot.plugins.emit(event, ...)`
Tells every plugin that listens. They get it a moment later. Returns `false` and why if it can't be sent, for example after
200 in a row.

### `ot.plugins.on(plugin, event, fn)`
Runs `fn` when that plugin emits the event. It doesn't matter which one loads first, and it goes on after a reload.

```luau
local ot = require("@opentruck")

ot.plugins.on("levels", "levelUp", function(p: ot.Player, level: number)
    ot.say(`{p.name} is level {level} now!`)
end)
```

### `ot.plugins.running(plugin)`
Whether that plugin is loaded. Plugins load in alphabetical order, so in `ot.onLoad` the later ones aren't there yet.

You can pass text, numbers, true/false, players and tables of those, up to 256 KB. The other plugin gets a copy, so changing it
doesn't change yours.

## Web requests

For Discord messages, company trackers and the like. Ask for it in `plugin.toml` and list the sites:

```toml plugin.toml
http = true
allowed_hosts = ["discord.com", "*.example.com"]
```

It stays off until the server owner [turns it on](/docs/bundled-plugins#let-a-plugin-use-the-web). Only `https://` works.
`*.example.com` is every site under it, but not `example.com` itself. `"*"` allows any site, and the server's log keeps
warning about that, so list the real ones.

### `ot.http.post(url, options, done)`
Sends something. `done` is optional. Without it, a failure only goes to the log.

```luau
local ot = require("@opentruck")

local WEBHOOK: string = ot.settings.webhook

ot.onPlayerJoin(function(p)
    ot.http.post(WEBHOOK, {
        json = { content = `{p.name} is on the road`, allowed_mentions = { parse = {} } },
    })
end)
```

Anyone with a webhook address can post there, so keep it in your [settings](/docs/plugin-files#settings) and out of your code.
The empty `parse` stops a player named `@everyone` from pinging your whole Discord.

| Option | What it is |
|---|---|
| `json` | A table to send as JSON |
| `body` | Text to send instead |
| `headers` | Like `{ Authorization = "..." }` |
| `timeout` | 1 to 30 seconds. Default 10 |

### `ot.http.get(url, done, options)`
Asks for something. `done` gets the reply, or `nil` and why there is none. A page that doesn't exist is a reply too, so check `ok`.

```luau
local ot = require("@opentruck")

ot.onCommand("record", function(p)
    local sent, why = ot.http.get("https://api.example.com/record", function(reply, err)
        if reply and reply.ok and reply.json then
            p:send(`The record is {reply.json.miles} miles`)
        else
            p:send(`No idea: {err or reply and reply.status}`)
        end
    end)
    if not sent then
        p:send(`Can't ask: {why}`)
    end
end)
```

`reply` has `status`, `ok`, `body`, `json`, `headers` and `url`. `json` is there when the site says it's JSON.

### `ot.http.request(method, url, options, done)`
The same with `"PUT"`, `"PATCH"`, `"DELETE"` or `"HEAD"`.

### `ot.http.enabled()`
Whether the owner turned it on.

All of them return `false` and why if the request can't be sent. A plugin gets 60 a minute, and up to 1 MB each way. The
server doesn't wait for the answer, so nobody notices a slow site. Requests from `ot.onShutdown` still go out.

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
