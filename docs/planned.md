---
title: What's planned
nav: What's planned
description: opentruck features that are designed but not built yet. Web requests, storage, money, zones, jobs for one player and more.
---

Nothing on this page works yet. It's here so you know what's coming, and so you can say if a design is wrong before I
build it. Names and arguments can change. There are no dates.

The order is about how soon I want each one.

## Zones *

Areas on the map with a meaning: speed traps, safe areas, depots, toll roads.

```luau planned
ot.zones.create({
    id = "downtown",
    shape = { circle = { x = 1234, z = -5678, r = 400 } },
    effects = { speed_cap = 60, ghost = true, label = "Downtown" },
})

ot.onZoneEnter(function(p, zone)
    p:send(`Welcome to {zone.id}`)
end)
```

The effects run in the player's game, so they react right away. The enter and exit events come from the server, so a
player can't fake them.

## Player actions *

Things a server plugin should be able to do to a player directly: `p:setGps` *, `p:repair` *, `p:teleport` * and
`p:toast` *. You could build guided events, repair shops or a `/home` command with those.

## Truck info and truck events *

What somebody drives and hauls, in `p.truck` *, `p.trailer` *, `p.cargo` * and `p.damage` *.

### Truck events *
`ot.onDamage` *, `ot.onRefuel` *, `ot.onFine` * and `ot.onToll` *. For insurance, company costs or a driver score.

## Jobs *

### Jobs for one player *
Today a job goes to everyone. With `p:offerJob` * only one player gets it, and `income` * sets the pay.

```luau planned
ot.onCommand("apples", function(p)
    p:offerJob({
        srcCompany = "sf_port", srcCity = "san_francisc",
        dstCompany = "port_la", dstCity = "los_angeles",
        cargo = "apples",
        income = 12000,
    })
end)
```

### Job events *
`ot.onJobStart` *, `ot.onJobDeliver` * and `ot.onJobCancel` *. Company rankings and shared pay need these.

## Storage *

Data that's still there after a restart. `ot.store` * is for simple values, `ot.store.player` * is per player, and
`ot.db` * is SQLite for bigger things.

```luau planned
local wallet = ot.store.player(p)
wallet.set("visits", (wallet.get("visits") or 0) + 1)
```

## Money *

A balance per player, kept by your server: `p.money` *, `p:addMoney` * and `p:setMoney` *. The money in a player's save
is left alone, because one bad plugin could wreck somebody's profile.

## Web requests *

For Discord messages and company trackers. Off unless you turn it on.

```toml plugin.toml
http = true
allowed_hosts = ["discord.com", "*.example.com"]
```

```luau planned
ot.http.post("https://discord.com/api/webhooks/...", {
    json = { content = "The convoy starts in 10 minutes!" },
})
```

- **The host decides for the server side.** Asking in `plugin.toml` isn't enough. The host turns it on per plugin.
- **The player decides for the client side.** They see the sites when they join, and that those sites will see their IP.
- **Only sites on the list work.** `"*"` allows any site, and the console will nag you about it until you list the real
  ones.
- **`http_required = true`** * means a player who says no can't join. Without it they can still play.
- **Home networks are off limits.** A client plugin can never reach the player's router or other PCs.

## Mail *

`p:sendMail` * puts a message in an inbox in the F2 menu. It waits for players who are offline.

## Menus *

Pages in the F2 menu with buttons, lists and forms, made with `ot.ui.panel` *. Then a shop doesn't have to be a pile of
chat commands.

## For server owners

### Plugin settings *
A file per plugin that you can edit, so you don't have to change code and lose it in an update.

### `p:can(permission)` *
Permissions you give to roles, like `jobs.post`. Today each plugin checks role names in its own way.

### Time *
`ot.time.get` * and `ot.time.set` * for plugins.

### Plugins calling each other *
So a shop, fines and jobs can all use the same economy plugin.

## Later

- Groups with their own chat, votes, and badges on name tags.
- The game's road events, the same for everyone.
- Voice chat.
- A web API for Discord bots and trackers, in any language.
- A TypeScript template that compiles to Luau.

Missing something? Ask for it on the [Discord](https://discord.gg/DreXjtKJt3).
