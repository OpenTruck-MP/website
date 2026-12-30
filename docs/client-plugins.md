---
title: Client plugins
nav: Client plugins
description: Plugins that run in the player's game. Permissions, the join prompt, and messages between your server and client code.
---

A plugin can also have a part that runs in each player's game. Use it to show something on screen, read keys, or know
things only the game knows, like where the player is aiming.

Put the code in `client/main.luau`. The server sends it to everyone who joins, and it runs after they accept.

## Say what you need

List permissions in `plugin.toml`. A part of the API you didn't ask for is `nil`.

```toml
permissions = ["ui", "net"]
```

| Permission | Gives you | What the player reads before joining |
|---|---|---|
| `ui` | [Messages on screen](/docs/client-api#screen) | show messages and panels on your screen |
| `telemetry` | [The player's truck](/docs/client-api#the-players-truck) | read your truck's position, speed, pedals, gear and ghost state |
| `world` | [Aiming and previews](/docs/client-api#aiming-and-previews) | see where you aim and place objects only you can see |
| `input` | [Keys](/docs/client-api#keys) | take a few keys and the mouse while you use it (Esc gives them back) |
| `net` | [Messages to your server side](/docs/client-api#messages) | talk to its own server plugin |
| `camera` | [The camera](/docs/client-api#camera) | see and change your camera view, and limit which views you can pick |
| `fatigue` | [Sleep and breaks](/docs/client-api#sleep-and-breaks) | change your sleep and mandatory break timers |
| `storage` * | Data on the player's PC | keep a little data on your PC |
| `nametags` * | Badges on name tags | change name tags |
| `http` * | [Web requests](/docs/planned#web-requests-for-client-plugins) | which websites it uses, and that they see your IP |

Ask for as little as you can. Today a player accepts all of a server's plugins or leaves.

## Both sides together

The server side knows everyone and makes the decisions. The client side shows things. They send each other messages,
which need the `net` permission.

This plugin shows a banner on every screen when an admin types `/alert`. Its permissions are `ui` and `net`.

```luau server/main.luau
local ot = require("@opentruck")

ot.onCommand("alert", function(p, args)
    if string.lower(p.role) ~= "admin" then
        p:send("Only admins can do that.")
        return
    end
    ot.net.broadcast({ text = args })
end, "<text> - show a banner to everyone")
```

```luau client/main.luau
local ot = require("@opentruck")

ot.onMessage(function(msg)
    ot.ui.banner("alert", msg.text, "warn")
    ot.after(15, function()
        ot.ui.banner("alert", nil)
    end)
end)
```

Your editor needs the client version of the API here. Copy `opentruck_client.luau` from the `plugins` folder to
`client/opentruck.luau`.

## Don't trust the client

A player can change what their game sends. When a message arrives on the server, check everything: that it's a table,
that numbers are in range, that this player may do this. The client side can ask, and the server side decides.

```luau server/main.luau
local ot = require("@opentruck")

ot.onClientMessage(function(p, msg)
    if type(msg) ~= "table" or type(msg.minutes) ~= "number" then
        return
    end
    if string.lower(p.role) ~= "admin" then
        return
    end
    ot.weather.set(true, math.clamp(msg.minutes, 1, 30))
end)
```

## Limits

- 8 client plugins per server.
- 1 MB and 256 files each. Only `.luau` and `.lua` files from `client/` and `shared/` are sent.
- Players keep a copy, so they only download a plugin again when it changes.
- Your code is sent as text. Players can read it, so keep secrets on the server side.
