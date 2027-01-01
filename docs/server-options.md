---
title: Server options
nav: Server options
description: Every option of the opentruck server, with defaults, and the settings file.
---

Put your settings in `server_config.toml` next to the server. The server makes that file the first time you start it. Each line is an option from this page, without the two dashes:

```toml
bind = "0.0.0.0"
name = "Night haul"
max = 16
allowlist = true
prop-roles = ["owner", "helper"]
```

- Text needs quotes, numbers don't. `true` and `false` mean `on` and `off`.
- The server reads the file when it starts, so restart it after a change.
- If something in the file is wrong, the server doesn't start and tells you what it is.

You can also write options after the program name. Those win over the file:

```sh
opentruck_server.exe --max 8 --weather rain
```

## Network

### `--bind <ip>`
The address to listen on. The default is `127.0.0.1`, which only your own PC can reach. Use `0.0.0.0` for everyone.

### `--port <n>`
UDP port. Default `42870`. With another one, players have to type it too, unless you [use your own domain](/docs/domain).

### `--name <text>`
The name players see.

### `--description <text>`
One line about your server, like `"Convoys every evening at 20:00"`. Up to 120 characters. The server list in the game doesn't
show it yet.

### `--mode freeroam|convoy|company|roleplay`
What kind of server it is, also for the server list. Leave it out if none of them fits.

### `--max <n>`
Player limit, 1 to 255. Default 32.

### `--game ats|ets2`
Which game this server is for. Players of the other game are refused. Default `ats`. The ETS2 side hasn't been run in
the game yet.

### `--max-per-ip <n>`

How many players can join from one address. Default 8. `0` turns the limit off.

### `--prop-roles <roles>`

Which roles can place, move and remove props and use saved layouts. Default `owner,admin`. `all` lets every player do it.

### `--auth required|optional`

With `required`, the default, players have to prove their player key before they're in, so banning a key works. `optional`
also lets in clients without a key.

### `--allowlist on|off`

With `on`, only players on your [allowlist](/docs/admin#allowlist) get in. Default `off`. It needs `--auth required`. Your server is still
on the [public map](#option-public-map) unless you turn that off too.

### `--public-map on|minimal|off`

With `on`, the default, [opentruck.xyz/map](/map) shows your server and where its players are. Servers with a password or an
allowlist are on it too. `minimal` only shows your server and how many players are on, without names or positions. `off` hides the
whole server. Please use `minimal` over `off` if you can, it's how we see if people like opentruck. Players can hide themselves in their own settings. A server on
`127.0.0.1` is only shown if you add `--public-map on`.

### `--map-address <address>|off`

Shows an address next to your server on the public map, like `play.example.com:42870`, so people know where to join. Anyone can
see it and copy it. Default `off`, then the map shows no address. The server never fills it in for you, because it could be your
home address. Leave the port out if it's 42870, or if your [domain has an SRV record](/docs/domain).

The map also shows a few tags: your [`--mode`](#option-mode), whether there's a password or an allowlist, AI traffic and plugins
that send something to the players.

### `--guest-hours <hours>`

Someone who has driven less than this on your server is a guest: others drive through them, and they can't place props. It
makes ramming people with a fresh key pointless. Default `0`, nobody is a guest. 3 is a good start.

Only driving counts, so waiting in a parking lot doesn't help. A [role](/docs/admin#roles) ends it, and so does
[`trust <id>`](/docs/admin#playtime). Players without a key are always guests. They all get a message that says so.

### `--zones-on-map on|off`

With `on`, [zones](/docs/admin#zones) you make from now on are shown on the public map too. Default `off`. `zone map <name> on` and
`off` change one zone, whatever this is set to. With `--public-map minimal` or `off` no zone is shown.

### `--hz <n>`
How often each player's game sends its position, 1 to 60 times a second. Default 20. Higher is smoother and uses more
bandwidth.

The server sends every player's position to everyone else, so its upload grows much faster than the player count:

```bandwidth
```

These figures are calculated from the packet size, with everyone online and pulling a trailer. The recommended speed is the
traffic plus half again, rounded up, so your connection has room for other things. Double `--hz` and you need double the
upload. `--traffic shared`, plugins and files sent to players come on top.

Players need very little. On a full server of 32 at the default rate, each one downloads about 0.9 Mbit/s and uploads
less than 0.1.

### `--slow-parked on|off`

With `on`, the default, a truck that has stood still for 10 seconds is passed on to the others about every 2 seconds. When it
moves, steers or switches a light, they get everything again right away. The upload figures above don't count this, so
a server with parked trucks needs less.

## Time and weather

### `--time <HH:MM>`
Time of day at the start. Without it, the server takes the clock of the first player who joins.

### `--rate <n>`
Game seconds per real second. 20 matches the game on open roads and 3 matches it in cities.

### `--weather clear|rain`
Weather at the start. Without it, the server rolls.

### `--rain-chance <0..1>`
How likely each later roll is to be rain. Default 0.3.

## Traffic

### `--traffic off|local|auto|shared`

| Mode | What players get |
|---|---|
| `off` | No AI cars. This is the default |
| `local` | Everyone gets their own cars, and other players can't see them |
| `auto` | Your own cars while nobody is within 1500 m, none when someone is close |
| `shared` | Everyone sees the same cars. Still being tested, so expect trouble |

### `--handover on|off`
With `--traffic shared`, whether a car moves to a nearby player when its owner drives away. Default `on`.

### `--handover-pause on|off`
With `--traffic shared`, whether a player's cars move to players within 300 m when they pause the game. When it's `off`, those cars stop
for everyone. Default `on`. Does nothing with `--handover off`.

## Rules

Game settings that are the same for everyone on your server. Leave one out, or set it to `player`, and players keep their own.

**The mod can't follow these yet.** The server sends them, and the next versions of the mod will learn them one by one.

### `--fatigue on|off`
Whether drivers get tired and have to take breaks.

### `--fines on|off`
Whether the game gives fines.

### `--fuel on|off`
Whether driving uses fuel.

### `--speed-limit <km/h>|off`
The most a truck can drive, 20 to 200 km/h. `65mph` works too. `off` means nobody has a speed limiter.

### `--traffic-density <0-10>`
How much AI traffic there is, like the setting in the game. It needs [`--traffic`](#option-traffic) on.

You can change all of them while the server runs, see [Rules](/docs/admin#rules).

## Admin and files

### `--config <file>|off`
Another settings file. Default is `server_config.toml` next to the server. This only works on the command line.

### `--http <ip:port>|off`
Where the [admin page](/docs/admin#the-admin-page) listens. Default `127.0.0.1:42880`, so only the server's own PC can
open it.

### `--admin-token <text>`
The password for the admin page. Without it, the server makes one and puts it in `admin_token.txt`.

### `--plugins <folder>|off`
Where plugins are. Default is `plugins` next to the server.

### `--layouts <folder>`
Where the server keeps saved props, bans, mutes, roles, jobs, money, the allowlist, its ID for the public map, plugin settings and what plugins save. Default is `layouts` next to the server.

### `--verbose`
More lines in the log.
