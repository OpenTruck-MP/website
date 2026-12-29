---
title: Storage
nav: Storage
description: Save values from an opentruck server plugin so they are still there after a reload or a restart, for the whole plugin or per player.
---

Values you save here are still there after a reload or a server restart. Every plugin has its own, and plugins can't see each
other's.
You don't have to turn anything on in `plugin.toml`.

```luau
local ot = require("@opentruck")

ot.onPlayerJoin(function(p)
    local mine = ot.store.player(p)
    local visits = (mine.get("visits") or 0) + 1
    mine.set("visits", visits)
    p:send(`Visit number {visits}. Welcome back!`)
end)
```

## For the whole plugin

### `ot.store.get(key)`
The value saved under that key, or `nil`. A table is a new copy every time, so save it again after you change it.

### `ot.store.set(key, value)`
Saves a value. `nil` removes it. Returns `true`, or `false` and why it couldn't be saved.

```luau
local ot = require("@opentruck")

ot.onCommand("motd", function(p, args)
    if p.role ~= "owner" then
        p:send(ot.store.get("motd") or "No message set.")
        return
    end
    local ok, why = ot.store.set("motd", args)
    p:send(if ok then "Saved." else `Not saved: {why}`)
end, "[text] - read or set the message of the day")
```

### `ot.store.keys(prefix)`
A sorted list of the keys that have a value. With a prefix, only the ones that start with it.

## For one player

### `ot.store.player(p)`
Gives you `get`, `set` and `keys` for one player's own values. Call them with a dot, like `mine.get("visits")`.

- Values go with the player's key, so they're still there when somebody changes their name.
- It works in `ot.onPlayerLeave` too.
- For somebody who's offline, give it their `p.key` as text.
- A player without a key has no storage: `get` is `nil` and `set` returns `false`. That only happens with
  [`--auth optional`](/docs/server-options#option-auth).

## What you can save

Text, numbers, `true` and `false`, and tables of those. A table is either a list without gaps or has text as its keys. You
can't mix the two. Players, functions and other objects can't be saved, so save `p.key` instead of `p`.

| | Limit |
|---|---|
| Key | 128 bytes |
| One value | 64 KB |
| Tables in tables | 16 deep |
| One plugin | 64 MB |

## Where it is

Each plugin has a file in `layouts/plugin_data`, named after the plugin's id. It's a normal SQLite database, so you can open it
in any SQLite browser. To wipe a plugin's data, stop the server and delete its files there.

Changes are written ten times a second. If the server crashes you lose a tenth of a second at most. If the whole PC loses power
it can be a bit more.
