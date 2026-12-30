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
| `ghost_on_pause` | Ghosts paused players and anyone who just joined | no |
| `traffic_auto` | The `--traffic auto` rule, written as a plugin | no |

## Turn one on or off

Open the plugin's `plugin.toml`, set `enabled`, then run `plugin reload <id>`:

```toml
enabled = false
```

You can also delete the folder.

## Change how one works

The settings are at the top of its `server/main.luau`. In `job_board`:

```luau server/main.luau
local SLOTS = 3
local ROTATE_MINUTES = 20
```

Edit, save, `plugin reload job_board`. An update of the server zip would overwrite your change, so keep a copy. Proper
[config files](/docs/planned#plugin-settings) are planned.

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
