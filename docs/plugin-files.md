---
title: What's in a plugin
nav: Files and limits
description: The plugin folder, plugin.toml, loading your own modules with require, and the CPU and memory limits.
---

## The folder

| Path | What it's for |
|---|---|
| `plugin.toml` | Name, version and what it needs. Required |
| `server/main.luau` | Runs on the server |
| `client/main.luau` | Sent to players and runs in their game. See [client plugins](/docs/client-plugins) |
| `settings.toml` | [Settings](#settings) the server owner can change |
| `shared/` | Modules both sides can load |
| `.luaurc`, `opentruck.luau` | For your editor only |

A plugin can have a server side, a client side, or both. `init.luau` works as well as `main.luau`.

## plugin.toml

```toml
id = "night_haul"
name = "Night haul"
version = "1.2"
author = "you"
api = 1
enabled = true
permissions = ["ui", "net"]
```

| Key | What it is |
|---|---|
| `id` | Same as the folder. Lowercase letters, digits, `_` and `-`, at most 32. Required |
| `api` | API version, `1` today. Required |
| `name`, `version`, `author` | Shown in the log and to players |
| `main` | Another file to start from |
| `enabled` | `false` skips the plugin, unless the server owner turns it on |
| `permissions` | What the client side may use |
| `http` | `true` asks the server owner for [web requests](/docs/server-api#web-requests) |
| `allowed_hosts` | Websites it may reach, like `["discord.com", "*.example.com"]` |
| `http_required` * | Players have to allow web access to join |

Text, numbers, true/false and lists work. A line it can't read is an error, so a typo won't be skipped without telling
you.

## Settings

Put what a server owner may want to change in `settings.toml`, with a comment above each one:

```toml settings.toml
# How many trucks fit in a convoy
size = 8
greeting = "Follow the leader!"
```

### `ot.settings`
All of them, with the owner's changes. You can't write to it.

```luau
local ot = require("@opentruck")

local SIZE: number = ot.settings.size

ot.onCommand("size", function(p)
    p:send(`A convoy has {SIZE} trucks. {ot.settings.greeting}`)
end)
```

The owner changes them in `layouts/plugin_settings/<id>.toml`, which the server makes with your comments in it. They can only
give a setting the same kind of value as yours. A number can still be 0 or below, so check that where it matters. Only the
server side has `ot.settings`, so [send](/docs/server-api#ot-net-send) your client side what it needs.

## Split your code up

```luau shared/greeting.luau
return function(name: string): string
    return `Welcome, {name}!`
end
```

Then load it with `require`:

| You write | You get |
|---|---|
| `require("@opentruck")` | The API |
| `require("./other")` | A file next to this one |
| `require("../shared/greeting")` | A path from this file |
| `require("@shared/greeting")` | A file in `shared/` |
| `require("@server/thing")` | A file in `server/`, or `@client/` on the client |

A file runs once, and everyone who requires it gets the same result. You can't load anything outside the plugin's folder.

## Limits

Each plugin runs alone, in its own sandbox. It can't touch files or the rest of the server, and it can only talk to other
plugins by [calling them](/docs/server-api#other-plugins).

| | Server side | Client side |
|---|---|---|
| Time per event or timer | 50 ms | 4 ms |
| Time to load | 1 second | 100 ms |
| Memory | 64 MB | 32 MB |
| Errors before it's stopped | 3 in a minute | 3 |
| Timers | 1000 | |
| Shortest `ot.every` | 0.1 s | 0.05 s |

If a plugin takes too long it's stopped with an error. Catching that error with `pcall` doesn't help, it gets stopped
again. If you have a lot to work through, do a bit of it on each timer.

Client limits are lower because the plugin shares a frame with the game.

## Keeping data

Everything in a plugin's variables is gone when it reloads or the server restarts. Use [storage](/docs/storage) for what has to
stay.

## What you can't do yet

- **Reach the internet on its own.** [Web requests](/docs/server-api#web-requests) are off until the host allows them.
