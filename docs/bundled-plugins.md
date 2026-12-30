---
title: Bundled plugins
nav: Bundled plugins
description: The plugins that come with the opentruck server, what each one does, and how to turn them on or off.
---

These come with the server, in its `plugins` folder. They're also the best examples to copy from.

| Plugin | What it does | Starts on |
|---|---|---|
| `welcome` | Greets players and announces who joins and leaves | yes |
| `chat_tools` | Message of the day, a word filter, `/motd`, `/roll`, `/where`, `/seen`, `/barrier` | yes |
| `job_board` | Keeps three contracts on offer near the players and swaps one every 20 minutes. `/depot` lists companies near you | yes |
| `storm` | Ten minutes of rain at the top of every real hour | yes |
| `map_roles` | Colours players on the map by role. `/maphide` hides staff | yes |
| `prop_editor` | `/place <model>` puts objects in the world, with a preview. For the `admin` and `owner` roles, and whoever [may](/docs/admin#permissions) `prop_editor.place` | yes |
| `camera_lock` | `/cam` locks or limits your own camera | yes |
| `break_reminder` | Warns you when you're tired or a break is due. `/rest` resets both | yes |
| `ghost_alert` | Tells you when others can drive through you | yes |
| `votes` | Players vote with `/vote`, `/yes` and `/no`: kick someone, rain or no rain, day or night | no |
| `police` | `/radar` and `/fine` for the roles you pick | no |
| `ghost_on_pause` | Ghosts paused players and anyone who just joined | no |
| `traffic_auto` | The `--traffic auto` rule, written as a plugin | no |

## Turn one on or off

Every plugin has a file in `layouts/plugin_settings` next to your server, like `storm.toml`. The server makes it the first
time it sees the plugin. Take the `#` away in front of `enabled`, then run `plugin reload storm`:

```toml
enabled = false
```

For one that starts off, write `enabled = true`. An update of the server doesn't touch these files.

## Change how one works

Its settings are in the same file, with a `#` in front of each. For `job_board`, five jobs instead of three:

```toml layouts/plugin_settings/job_board.toml
# How many jobs are on offer at once
slots = 5
```

Save it and run `plugin reload job_board`. Settings you leave alone keep the plugin's own value, also when an update changes
it. If the file has a mistake, the plugin doesn't start and the log says which line it is.

## Let players vote

The `votes` plugin is off at first, because players can kick each other with it. To turn it on and only allow votes about the
weather and the time:

```toml layouts/plugin_settings/votes.toml
enabled = true
topics = ["rain", "clear", "day", "night"]
```

Run `plugin reload votes`, and players can type `/vote rain`. It passes when more than 60% of the votes are yes and at least three
players said yes. On a small server, set `min_yes` lower. Everyone has one vote, [guests](/docs/server-options#option-guest-hours)
have none, and players with a role can't be voted out.

## Players as police

Turn on the `police` plugin in its settings file, then make a role and allow it. In the admin page's console:

```sh
role define police #3b82f6
role allow police police.duty
role set 3 police
plugin reload police
```

`3` is the player's id. They can now type `/radar` to see how fast the trucks near them are, and `/fine 5 500 speeding` to fine
player 5. They have to be within 200 metres for that.

Fines come out of the [balance on your server](/docs/player#money), not the money in the game. Everybody starts at 0 there, so you
need a plugin that lets players earn some. How far, how high and how often is in the plugin's settings.

## Let a plugin use the web

A plugin can ask to use websites, for example to post in your Discord. It can't until you say so. The log names the sites it
wants when it loads. To allow it, add this to its file and reload it:

```toml
http = true
```

It can only reach the sites it listed. If it needs one of yours, or something on your own network, add that:

```toml
http = true
http_hosts = ["tracker.example.com", "192.168.1.20:8080"]
```

Be careful with a plugin that asks for `*`. That's any website, and the log keeps warning you about it.

`settings.toml` in the plugin's own folder has the full list. Don't edit that one, an update overwrites it.

## Place objects with prop_editor

Give yourself the `admin` role, then type `/place` and a model name in chat. The object follows your aim until you place
it.

| Key | What it does |
|---|---|
| `Enter` or left click | Place it |
| `Q` `E` or the wheel | Turn it. Hold `Shift` for 1° steps |
| `PageUp` `PageDown` | Raise or lower |
| Arrows | Hold it still and nudge it |
| `F` | Hold it there, or follow your aim again |
| `G` | Drop it to the ground |
| `T` | Follow the slope, or stand upright |
| `C` | Solid, or drive-through |
| Right click | Remove the nearest one |
| `Backspace` | Undo |
| `Esc` | Done |

`/place remove` takes away the nearest one and `/place clear` removes everything the editor placed.
