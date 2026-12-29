---
title: Run your server
nav: Commands and roles
description: The admin page, console commands, roles, kicks and bans on an opentruck server.
---

You can manage a running server from the admin page in a browser, or with commands.

## The admin page

Open `http://127.0.0.1:42880/` on the server's PC and paste in the token from `admin_token.txt`, which is next to the
server. The page has a map, the player list, chat, and a console that takes every command below.

It listens on the server's own PC only. If you open it up with `--http 0.0.0.0:42880`, keep it inside your network. It's
plain HTTP, so the token isn't encrypted on the way.

## Commands

Type them in the admin page's console. You can also write them into `server_cmd.txt` next to the server, one per line.
The server reads the file and empties it.

### Players

| Command | What it does |
|---|---|
| `players` | Who's on, with ids, keys and positions |
| `kick <id> [reason]` | Removes them. They can rejoin after 60 seconds |
| `ban <id> [reason]` | Bans their address, name and key |
| `ban ip <value>` | Also `ban name` and `ban key`, for someone who already left |
| `bans` | The ban list with numbers |
| `unban <number>` | Lifts a ban |
| `say <text>` | A server message in everyone's chat |
| `mute <id> [minutes]` | No chat for 10 minutes, or as long as you say. `0` is until you unmute |
| `unmute <id>` | Lets them chat again |
| `mutes` | Who's muted. Mutes are forgotten when the server restarts |

Someone who deletes their player key gets a new one, so a determined player can get around a ban.

### World

| Command | What it does |
|---|---|
| `time <HH:MM>` | Sets the time of day for everyone |
| `weather rain [minutes]` | Rain now. `weather clear` works the same way |
| `weather chance <0..1>` | How likely the next rolls are to be rain |
| `hz <n>` | How often players send their position |

### Server jobs

| Command | What it does |
|---|---|
| `job post <from company> <from city> <to company> <to city> <cargo> [hours] [urgency]` | Puts a job in everyone's freight market |
| `job list` | Jobs on the server |
| `job remove <id>` | Takes one away. `all` removes every job |

The names are the game's own short ones: `job post sf_port san_francisc port_la los_angeles beverages`. They stop at 12
characters, which is why San Francisco is cut off.

### Plugins

| Command | What it does |
|---|---|
| `plugin list` | What's loaded, with memory and CPU use |
| `plugin reload <id>` | Loads it again after you change it. `all` also finds new folders |
| `plugin unload <id>` | Stops it |

## Roles

A role is a name and a colour. It shows on name tags and in chat, and plugins can check it.

```sh
role define admin #ffb000
role set 3 admin
```

The first line makes the role. The second gives it to the player with id 3, and `players` shows the ids.

| Command | What it does |
|---|---|
| `roles` | Every role and who has it |
| `role define <name> <#rrggbb>` | Makes a role or changes its colour |
| `role set <id or key> <role>` | Gives it. Use `none` to take it away |
| `role delete <name>` | Removes the role |

Roles belong to the player's key, so they survive a name change. A role has no powers by itself. The bundled
`prop_editor` looks for `admin` or `owner`, for example. Permissions you can set per role are
[planned](/docs/planned#p-can).

## Files

These are in the `layouts` folder next to the server:

| File | What's in it |
|---|---|
| `_roles.txt` | Roles and who has them |
| `_bans.txt` | Bans |
| `_jobs.txt` | Jobs you posted with `job post` |
| `_autosave.props` | Props that come back after a restart |

Back up that folder and you have your whole server, apart from the plugins. Edit the files only while the server is off.
