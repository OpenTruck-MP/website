---
title: Server plugins in Luau
description: opentruck servers can run Luau plugins, each in its own sandbox with a CPU budget and a memory cap. Servers can also send small plugins to players, who decide whether to run them.
date: 2026-10-16
tags: plugins, luau
---

opentruck servers can be scripted now. A plugin is a folder with a `plugin.toml` and some
[Luau](https://luau.org/) code. It can react to players joining and leaving, chat commands, weather rolls and truck
positions, and it can post jobs, change the weather, switch ghosting on and off, or place props.

This is the `storm` example that ships with the server. At the top of every real-world hour it brings in a
10-minute storm, and it stops the server's normal weather from rolling rain twice in a row.

```lua
local ot = require("./opentruck")

local STORM_MINUTES = 10
local last_hour = -1

ot.every(30, function()
    local hour = math.floor(os.time() / 3600)
    if hour ~= last_hour and os.time() % 3600 < 60 then
        last_hour = hour
        ot.weather.set(true, STORM_MINUTES)
        ot.broadcast("A storm is rolling in")
    end
end)

ot.onWeatherRoll(function(roll)
    -- ot.weather.get() is still the weather that is ending now
    if ot.weather.get().rain and roll.rain then
        return false -- clear instead
    end
    return nil
end)
```

The other examples are a job board, automatic AI traffic, ghosting for paused players, a welcome message, and some
chat tools.

## Keeping plugins in a box

People will run plugins they didn't write, so each one gets its own Luau VM with no file or network access. A server
plugin gets 50 ms of CPU per event or timer call, a second to load, and 64 MB of memory. If it loops forever, it's
stopped when the budget runs out (catching the error with `pcall` doesn't help: it gets stopped again at the next
loop). Three errors inside a minute and it's unloaded until someone reloads it. The rest of the server keeps going
either way.

## Plugins on the player's side

A server can also send small plugins to players' games. The prop editor works this way, and so does an alert when a
ghosted truck is close to you. Nothing runs until the player has seen the list of plugins and accepted it. Accepted
plugins are cached, and they get much tighter limits than server plugins (4 ms per call, 100 ms to load, 32 MB) so
they can't eat into frame time.

The plugin API's type definitions are generated from the same table that registers the functions in the server, and
they're rebuilt with every server build. An editor with Luau support can autocomplete against them, and they can't
drift out of date.
