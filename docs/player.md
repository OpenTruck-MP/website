---
title: Player
nav: Player
description: Everything a server plugin can read about a player and do to them.
---

You get a player from an event, from `ot.players()` or from `ot.player(id)`. It's safe to keep one in a variable. After
they leave, `p.online` is `false`, and it never turns into somebody else who gets the same id.

## Who they are

| Field | What it is |
|---|---|
| `p.id` | Number for this session. It's used again after they leave |
| `p.name` | The name they joined with |
| `p.key` | Stays the same when they change their name, so use it to remember somebody. Still there after they leave. Can be empty if the server runs with `--auth optional` |
| `p.role` | Their [role](/docs/admin#roles), empty if they have none |
| `p.roleColor` | The role's colour, like `0xFFB000` |
| `p.ip` | Their address |
| `p.online` | Still here |

### `p:can(permission)`
Whether the server owner lets them do something. Pick a name that starts with your plugin's id, and tell people in your
readme what it's called.

```luau
local ot = require("@opentruck")

ot.onCommand("convoy", function(p, args)
    if not p:can("convoy.start") then
        p:send("You can't start a convoy.")
        return
    end
    ot.say(`{p.name} starts a convoy: {args}`)
end, "<where> - start a convoy")
```

Nobody can do it until the owner allows it with [`role allow`](/docs/admin#permissions), so say so in your readme. Names
are lower case letters, digits, `_`, `-` and dots.

## Their truck

| Field | What it is |
|---|---|
| `p.x` `p.y` `p.z` | Position in game metres. `y` is height |
| `p.hasPosition` | `false` until the first position arrives |
| `p.speed` | Metres per second |
| `p.throttle` `p.brake` `p.clutch` | Pedals, 0 to 1 |
| `p.gear` | Above 0 is forward, below is reverse, 0 is neutral |
| `p.rpm` | Engine speed. 0 if it isn't known |
| `p.hasInputs` | `false` if their mod is too old to send pedals and gear |
| `p.paused` | Their game is paused |
| `p.ghost` | They're a ghost because [a plugin](/docs/world#ghosts) said so, they're in a [ghost zone](/docs/world#ghost-zones), or they're a guest |
| `p.guest` | They're new here, see [`--guest-hours`](/docs/server-options#option-guest-hours) |
| `p.group` | The number of their [group](/docs/playing#groups), 0 if they have none. Everyone in a group has the same one, until the server restarts |
| `p.hoursDriven` | How many hours they've driven on this server, all visits together. Standing still doesn't count |
| `p.hoursOnline` | How many hours they were on this server |
| `p.traffic` | `"local"` if they have their own AI cars, `"off"` if not |
| `p.truck` | The truck they drive, like `"peterbilt.389"`. Empty for about a second after they join |
| `p.truckName` | The same to show to people, like `"Peterbilt 389"` |
| `p.trailer` | The type of their trailer, like `"box"` or `"flatbed"`. Empty without one |
| `p.cargo` | What's in the trailer, with the names from [the list](/docs/names). Empty if there's nothing in it |
| `p.damage` * | How broken it is |

## Talk to them

### `p:send(text)`
A line only they see, up to 200 bytes.

### `p:toast(text)` *
A message on their screen. Today that takes a [client side](/docs/client-plugins).

## Money

A balance your server keeps. All plugins share it, and it's still there after a restart. It has nothing to do with the money
in their game or their save, so a bad plugin can't wreck somebody's profile.

### `p.money`
How much they have. Everybody starts at 0.

### `p:addMoney(amount)`
Gives them money, or takes it with a negative amount. Returns `true`, or `false` and why. If they don't have enough you get
`false` and nothing changes.

### `p:setMoney(amount)`
Sets the balance.

```luau
local ot = require("@opentruck")

local PRICE = 250

ot.onCommand("horn", function(p)
    if not p:addMoney(-PRICE) then
        p:send(`That costs {PRICE} and you have {p.money}.`)
        return
    end
    ot.say(`{p.name} paid {PRICE} to say HONK`)
end, "- waste your money")

ot.onCommand("money", function(p)
    p:send(`You have {p.money}.`)
end, "- your balance")
```

Players can't see their balance unless a plugin shows it, like `/money` here. Amounts are whole numbers. A player without a
key has no money, which only happens with [`--auth optional`](/docs/server-options#option-auth).

### `p:fine(amount, reason)`
Fines them. It takes the amount from their balance, or everything if they have less, and tells them the reason. Returns what
they paid, or `nil` and why.

```luau
local ot = require("@opentruck")

ot.onContact(function(p, other, contact)
    if contact.closing > 10 and not contact.ghosted then
        p:fine(500, `hit {other.name}`)
    end
end)
```

### `ot.money.get(p)`
### `ot.money.add(p, amount)`
### `ot.money.set(p, amount)`
The same for somebody who's offline. Give them the player's `p.key` as text.

An error in [`ot.db.transaction`](/docs/storage#ot-db-transaction) doesn't undo money, so change the money last.

## Remove them

### `p:kick(reason)`
They see the reason and can come back after 60 seconds.

### `p:ban(reason, hours)`
Bans their key, and their address for a day. Without `hours` it's permanent.

Kicks and bans have been tested on the server, but nobody has checked yet how the notice looks in the game.

## On the map

Players are blue dots on everyone's world map and minimap.

### `p:setMapColor(rgb)`
Another colour for their dot, like `0xFF3030`. `nil` goes back to blue. `p.mapColor` is the colour now.

### `p:setMapHidden(hidden)`
Hides their dot from everyone else. `p.mapHidden` tells you if it is.

```luau
local ot = require("@opentruck")

ot.onCommand("escort", function(p)
    p:setMapColor(0xFF3030)
    ot.say(`{p.name} is the escort, look for the red dot.`)
end, "- mark yourself as the escort")
```

Both go back to normal when your plugin unloads.

## Traffic and ghosts

### `p:setTraffic(mode)`
`"local"` gives them their own AI cars and `"off"` takes them away. Call [`ot.traffic.takeOver()`](/docs/world#ot-traffic-takeover) first.

### `p:setGhost(ghost)`
Makes them drive-through, or solid again. Call [`ot.ghost.takeOver()`](/docs/world#ot-ghost-takeover) first.

## Jobs

### `p:offerJob(job)`
A job only this player gets. [How it works](/docs/jobs#p-offerjob)

## Planned actions

### `p:sendMail(mail)` *
Mail they can read later, even if they're offline now. [More](/docs/planned#mail)

### `p:setGps(x, z)` *
Sets their GPS route.

### `p:repair()` *
Repairs their truck.

### `p:teleport(x, z)` *
Moves them somewhere else.
