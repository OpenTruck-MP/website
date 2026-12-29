---
title: Your first plugin
nav: Your first plugin
description: Write a small opentruck server plugin in Luau, load it, change it while the server runs, and get autocomplete in VS Code.
---

You'll make a plugin that greets players and adds a `/speed` command. You need a [running server](/docs/host) and a text
editor. If you've written Lua for FiveM or scripts for Roblox, you know most of this already.

## Make the folder

A plugin is a folder in the server's `plugins` folder. Make this one:

```sh
plugins/
  hello/
    plugin.toml
    server/
      main.luau
```

```toml plugins/hello/plugin.toml
id = "hello"
name = "Hello"
version = "1.0"
api = 1
```

The `id` has to match the folder's name.

## Write it

```luau plugins/hello/server/main.luau
local ot = require("@opentruck")

ot.onPlayerJoin(function(p)
    p:send(`Welcome, {p.name}! Type /speed to see how fast you're going.`)
end)

ot.onCommand("speed", function(p)
    local kmh = math.floor(p.speed * 3.6)
    p:send(`You're doing {kmh} km/h`)
end, "- your speed")
```

`ot` is the whole API. `p` is a [player](/docs/player). Speeds are in metres per second, so times 3.6 for km/h or 2.237
for mph. Text in backticks can have `{values}` in it.

## Load it

Run this in the [admin console](/docs/admin#commands):

```sh
plugin reload all
```

Join your server and type `/speed`. After a change you only need `plugin reload hello`, and nobody gets disconnected.

## When it breaks

Errors go to the server log with the file and line. A command that fails also tells the player.

Three errors within a minute unload the plugin, and the rest of the server carries on. Fix it and reload.

To see what's going on, print to the log:

```luau
local ot = require("@opentruck")

ot.log("players online:", #ot.players())
```

## Get autocomplete

1. Install [VS Code](https://code.visualstudio.com/) and the `luau-lsp` extension.
2. Copy `opentruck.luau` from the `plugins` folder into your plugin's `server` folder.
3. Copy the `.luaurc` file from `plugins/welcome` into your plugin's folder.
4. Open your plugin's folder in VS Code.

You get suggestions, the description of every function when you hover it, and a red line under mistakes. The server
ignores your copy of `opentruck.luau`, so it can't get in the way.

## Something bigger

This one makes it rain on a player who joins an empty server. It waits ten seconds, because a player who just joined has
only just finished loading.

```luau
local ot = require("@opentruck")

ot.onPlayerJoin(function(p)
    ot.after(10, function()
        if not p.online then
            return -- they left already
        end
        if #ot.players() == 1 and not ot.weather.get().rain then
            ot.weather.set(true, 5)
            p:send("All alone out here, and it starts to rain.")
        end
    end)
end)
```

Next, [what goes in a plugin folder](/docs/plugin-files), or straight to the [API](/docs/server-api).
