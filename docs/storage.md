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

## SQL

Saved values are enough for most plugins. When you need lists you can search or sort, like fines or a leaderboard, you can
use SQL. It's SQLite, in the same file.

```luau
local ot = require("@opentruck")

ot.db.exec("CREATE TABLE IF NOT EXISTS fines(player TEXT, name TEXT, amount INTEGER)")

ot.onCommand("fine", function(p, args)
    local amount = tonumber(args)
    if not amount then
        p:send("Use /fine <amount>")
        return
    end
    ot.db.exec("INSERT INTO fines VALUES(?, ?, ?)", p.key, p.name, amount)
    p:send("Fined.")
end, "<amount> - fine yourself")

ot.onCommand("fines", function(p)
    local top = ot.db.query("SELECT name, sum(amount) AS total FROM fines GROUP BY player ORDER BY total DESC LIMIT 5")
    for _, row in top do
        p:send(`{row.name}: {row.total}`)
    end
end, "- who paid the most")
```

Put values in as `?` and give them after the SQL. Never paste them into the text, because a player can pick a name that is
SQL.

### `ot.db.query(sql, ...)`
Runs one statement and returns a list of rows. A row is a table with the column names as keys. `NULL` is a missing field,
and `true` and `false` come back as 1 and 0.

### `ot.db.exec(sql, ...)`
Runs one statement and returns how many rows it changed.

### `ot.db.transaction(fn)`
Runs `fn`. If it has an error, everything it changed is undone, saved values too. Use it when two changes belong
together, or when you write a lot of rows, because it's much faster.

Wrong SQL is an error in your plugin, unlike `ot.store.set`, which returns `false`. A query has to fit in the
[time limit](/docs/plugin-files#limits) like the rest of your code. `ATTACH`, `PRAGMA`, `VACUUM`, temporary tables and
`BEGIN` don't work. You can read the `kv` table, where the saved values are, but not change it.

## Where it is

Each plugin has a file in `layouts/plugin_data`, named after the plugin's id. It's a normal SQLite database, so you can open it
in any SQLite browser. To wipe a plugin's data, stop the server and delete its files there.

Server owners can also [export it to a text file](/docs/admin#plugins), change it and import it again.

Changes are written ten times a second. If the server crashes you lose a tenth of a second at most. If the whole PC loses power
it can be a bit more.
