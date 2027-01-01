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

Discord bots and other programs use the [web API](/docs/web-api), with tokens of their own.

## Commands

Type them in the admin page's console. You can also write them into `server_cmd.txt` next to the server, one per line.
The server reads the file and empties it.

### Players

| Command | What it does |
|---|---|
| `players` | Who's on, with ids, keys and positions |
| `kick <id> [reason]` | Removes them. They can rejoin after 60 seconds |
| `ban <id> [time] [reason]` | Bans their key, and their address for a day |
| `ban ip <value> [time] [reason]` | Also `ban name` and `ban key`, for someone who already left |
| `bans` | The ban list with numbers |
| `unban <number>` | Lifts a ban |
| `say <text>` | A server message in everyone's chat |
| `mute <id> [minutes]` | No chat for 10 minutes, or as long as you say. `0` is until you unmute |
| `unmute <id>` | Lets them chat again. For someone who's offline, use the key or address `mutes` shows |
| `mutes` | Who's muted. Mutes stay after a restart |
| `modlog [text]` | The newest 20 kicks, bans, mutes and role changes, and who did them |

The time is a number with `m`, `h`, `d` or `w`, like `ban 3 7d ramming`, or `perm`. Without one a ban is permanent, except
`ban ip`, which ends after 7 days because addresses get shared and handed to other people. The player sees the reason and
when the ban ends. A player without a key (only with `--auth optional`) is banned by address.

Someone who deletes their player key gets a new one, so a determined player can get around a ban.

### Ban lists from other servers

You can follow another server's ban list. Whoever is on it can't join yours:

```sh
banlist add https://example.com/ban_list.txt
```

| Command | What it does |
|---|---|
| `banlist` | The lists you follow and how many players are on each |
| `banlist add <address>`, `banlist remove <address>` | Follow one, or stop |
| `banlist ignore <player key>` | Lets someone in anyway. Players with a role on your server always get in |
| `banlist update` | Reads the lists again now. That happens every 30 minutes by itself |
| `banlist export` | Writes your own bans to `ban_list.txt` in the `layouts` folder |

Only follow people you trust, because they decide who can't play on your server.

To share yours, run `banlist export` and put the file on any website. It has player keys and your reasons in it, no names or
addresses. Bans by name or address aren't exported. Run it again after new bans, the file doesn't update itself.

### Reports

Players send you a report with `/report <player> <what they did>`. They can do that for someone who left in the last half
hour too.

| Command | What it does |
|---|---|
| `reports` | The open ones. `reports all` has the closed ones too |
| `report <number>` | One report, with where that player was and their last 10 chat messages |
| `report close <number> [note]` | Marks it as done. The player who sent it is told, but doesn't see your note |

The admin page lists them under **Moderation**. To let a role read and close them in the game, allow it `server.reports`:

```sh
role allow helper server.reports
```

Helpers then see new reports in chat, and can use `/reports` and `/reports close <number> [note]`.

A player can send one report a minute and have five open. The server keeps the last 300.

### Mod log

Every kick, ban, mute, role change and allowlist change is written down with the time and who did it: the console, the admin
page or a plugin. `modlog bob` finds what happened to bob, and the admin page has it under **Moderation**.

### Zones

A zone is an area on the map, a circle or a shape with corners. In a ghost zone players drive through each other, which helps at a busy depot. A zone can also
show a message to whoever drives in or out.

| Command | What it does |
|---|---|
| `zones` | All of them, and how many players are in each |
| `zone add <name> <radius> <id>` | Makes one around that player. The radius is in metres |
| `zone add <name> <radius> <x> <z>` | Makes one at a position |
| `zone corner <name> <id>` | Puts a corner where that player is. Three corners make a zone |
| `zone corner <name> <x> <z>` | Puts a corner at a position |
| `zone corner <name> undo` | Takes the last corner off |
| `zone ghost <name> on\|off` | Players in it are ghosts |
| `zone map <name> on\|off` | Shows it on the [public map](/map) |
| `zone speed <name> <km/h>\|off` | Trucks can't go faster in it, 20 to 200. `30mph` works too |
| `zone enter <name> <text>` | What they read when they drive in. Without a text they read nothing |
| `zone leave <name> <text>` | The same for driving out |
| `zone label <name> <text>` | Shows this at the top of their screen when they drive in, up to 48 letters |
| `zone remove <name>` | Removes it |

The admin page shows them on its map and under **World**. To let a role make them in the game, allow it `server.zones`:

```sh
role allow helper server.zones
```

Park where you want one and type `/zone add depot 150`. The other commands work with a `/` in front too.

If a circle doesn't fit, drive around the area and type `/zone corner yard` at every corner. Go around it in order, because the
corners are connected in the order you make them. The zone starts working at the third one, and it can have up to 24. You
have to type at least three before the server restarts, it doesn't save one or two.

You can also write them into `_zones.txt` in the `layouts` folder, one per line. The server reads it again a few seconds
after you change it:

```
# name x z radius, then ghost, map, speed <km/h> and the texts if you want them
# with corners: name corners x z x z x z
# the texts are driving in, driving out and the label. Leave one empty to skip it
depot -106203 -61456 150 ghost map | Slow down, busy depot | Drive safe
port -114772 -8411 300 | Welcome to the port
yard corners 1000 2000 1200 2000 1200 2080 1000 2150 ghost speed 30
dallas 2500 -900 1200 speed 60 | | | Dallas City
```

New zones aren't on the public map, unless you turn on [`--zones-on-map`](/docs/server-options#option-zones-on-map). The map
shows a zone's name, where it is and whether it's a ghost zone, but not the texts.

Speed limits, labels, and zones on the maps in the game, need the next version of the mod. Everything else works with the current one. Where zones
overlap the lowest limit counts, also when [`--speed-limit`](/docs/server-options#option-speed-limit) is higher.

### Money

Balances that plugins use. See [money for plugins](/docs/player#money).

| Command | What it does |
|---|---|
| `money` | The 20 players with the most |
| `money <id or key>` | What one player has |
| `money add <id or key> <amount>` | Gives money. A negative amount takes it |
| `money set <id or key> <amount>` | Sets it |

### Playtime

Your server counts how long everyone was on, and how much of that they drove.

| Command | What it does |
|---|---|
| `playtime` | The 20 who drove the most |
| `playtime <id>` | One player. Use the key for someone who's offline |
| `trust <id>` | They're no guest any more, see [`--guest-hours`](/docs/server-options#option-guest-hours) |
| `untrust <id>` | Takes that back |

### Allowlist

Start the server with `--allowlist on` and only the players you add can join.

| Command | What it does |
|---|---|
| `allow <key> [name]` | Lets that player in. The name is only a note for you |
| `allow <id>` | Adds someone who's on right now |
| `disallow <id or key>` | Takes them off the list, and off the server if they're on |
| `allow` | Shows the list |

A player who isn't on it is told their key when they try to join, so they can send it to you. The list is
`_allowlist.txt`, one `<key> <name>` per line, and you can edit it while the server runs.

An allowlist doesn't take your server off the [public map](/docs/server-options#option-public-map). `--public-map off` does.

### World

| Command | What it does |
|---|---|
| `time <HH:MM>` | Sets the time of day for everyone |
| `weather rain [minutes]` | Rain now. `weather clear` works the same way |
| `weather chance <0..1>` | How likely the next rolls are to be rain |
| `hz <n>` | How often players send their position |

### Rules

Game settings that are the same for everyone. [Server options](/docs/server-options#rules) has the list and what each one does. The mod
can't follow them yet, so for now this only prepares your server.

| Command | What it does |
|---|---|
| `rules` | What each one is now |
| `rule fatigue off` | Sets one until the server restarts. `on`, `off` or `player`, which lets players keep their own |
| `rule speed-limit 90` | In km/h, `65mph` works too |
| `rule traffic-density 5` | 0 to 10 |

Put it in `server_config.toml` to keep it. A [plugin](/docs/world#rules) can change a rule too, and then the plugin's one counts.

### Server jobs

| Command | What it does |
|---|---|
| `job post <from company> <from city> <to company> <to city> <cargo> [hours] [urgency]` | Puts a job in everyone's freight market |
| `job list` | Jobs on the server |
| `job remove <id>` | Takes one away. `all` removes every job |

The names are the game's own short ones: `job post sf_port san_francisc port_la los_angeles beverages`. They stop at 12
characters, which is why San Francisco is cut off. They're all in the [name list](/docs/names), with who sends and takes what.

### Plugins

| Command | What it does |
|---|---|
| `plugin list` | What's loaded, with memory and CPU use |
| `plugin reload <id>` | Loads it again after you change it. `all` also finds new folders |
| `plugin unload <id>` | Stops it |
| `plugin export <id>` | Writes its [saved values](/docs/storage) to `plugin_data/<id>.json` in the layouts folder |
| `plugin import <id>` | Reads that file back and restarts the plugin |

An import replaces all of the plugin's saved values. The old ones go to `<id>.before_import.json` first, and if the
file has a mistake nothing changes. Tables a plugin made with SQL aren't in the export.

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

Roles belong to the player's key, so they survive a name change. A role has no powers by itself, except
that some plugins look for `admin` or `owner`. The rest you allow yourself.

### Permissions

A plugin can ask if a player may do something, and you decide which roles may.

| Command | What it does |
|---|---|
| `role allow <role> <permission>` | Lets everyone with that role do it |
| `role disallow <role> <permission>` | Takes it away again |

`role allow helper prop_editor.place` lets helpers place props with `prop_editor`, for example. The plugin's readme should
tell you the names.

- `jobs.*` allows everything that starts with `jobs.`, and `*` allows everything.
- Use `member` as the role to allow something for every player.
- `roles` shows what each role may do. Deleting a role also deletes its permissions.

To run several servers with one list, put it on a website and let `tools/linux/roles_sync.sh` fetch it into
`_roles_synced.txt`, from cron for example. Roles you set on the server itself win over that list.

## Words you don't want in chat

Make `_chat_filter.txt` in the `layouts` folder, with one word or phrase per line:

```
# stars in chat
darn
*heck*
# not sent at all
!worseword
```

- `darn` becomes `****`, but `darned` stays. Big and small letters are the same.
- With a `*` at the start or end it also counts inside longer words, so `*heck*` catches `heckler`.
- With a `!` in front the message isn't sent, and the player is told.

It works for private messages too, but not for player names. The server log still has what they wrote. The server reads the
file again a few seconds after you change it. To turn it off, empty the file.

## Models players can place

Players who can place props can use any model in the game. To keep it to a few, make `_prop_models.txt` in the `layouts`
folder, with one model per line:

```
# barriers
/model/barrier/road/*
```

A `*` at the end allows everything that starts like that. The paths are in the [model list](/docs/models). The server
reads the file again a few seconds after you change it. To allow every model again, make it one line with `/*`.

It counts for `prop_editor` too. Props that are already there stay, and other plugins and layouts can use any model.

## Files

These are in the `layouts` folder next to the server:

| File | What's in it |
|---|---|
| `_roles.txt` | Roles, who has them and what they may do |
| `_roles_synced.txt` | Optional. Same format, for a role list another program writes. It's read again when it changes |
| `_bans.txt` | Bans |
| `_shared_bans.txt` | The ban lists you follow, and who may play anyway |
| `_mutes.txt` | Mutes |
| `_reports.txt` | Reports from players |
| `_modlog.txt` | The whole mod log. New lines go at the end |
| `_chat_filter.txt` | Optional. [Words you don't want in chat](#words-you-dont-want-in-chat). It's read again when it changes |
| `_allowlist.txt` | Who can join with `--allowlist on`. It's read again when it changes |
| `_map_token.txt` | Your server's secret ID for the public map. Without it the map sees a new server |
| `_jobs.txt` | Jobs you posted with `job post` |
| `_zones.txt` | Your [zones](#zones). It's read again when it changes |
| `_autosave.props` | Props that come back after a restart |
| `_prop_models.txt` | Optional. The [models players can place](#models-players-can-place). It's read again when it changes |
| `_playtime.sqlite` | How long every player was on and drove, with their key and name |
| `_api_tokens.txt` | Tokens for the [web API](/docs/web-api). Keep it to yourself |
| `_money.sqlite` | Every player's money, once a plugin or you gave somebody some. Back it up while the server is off |
| `plugin_settings` | Your [settings](/docs/bundled-plugins#change-how-one-works) for each plugin. They count after `plugin reload <id>` |
| `plugin_data` | What plugins [saved](/docs/storage), a file for each plugin. Back it up while the server is off |

Back up that folder and you have your whole server, apart from the plugins. Edit the files only while the server is off, except the ones
that are read again.
