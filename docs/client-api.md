---
title: Client API
nav: Client API
description: What a plugin can do inside the player's game. Screen messages, truck data, aiming, keys, camera and driver fatigue.
---

This is for `client/main.luau`. If you haven't yet, read [client plugins](/docs/client-plugins) first. Each part needs its
permission in `plugin.toml`.

## Always there

`ot.log`, `ot.now`, `ot.after`, `ot.every`, `ot.cancel`, `ot.onLoad`, `ot.onUnload` and `ot.onTick` work like they do
[on the server](/docs/server-api#timers). `ot.log` writes to the player's own `opentruck.log`.

### `ot.has(permission)`
Whether your plugin got that permission.

## Screen

Permission: `ui`

### `ot.ui.toast(text, options)`
A short message near the top. Options are `seconds` (1 to 30, default 5) and `kind`: `"info"`, `"good"`, `"warn"` or
`"bad"`. Four show at once and the rest wait.

### `ot.ui.banner(key, text, kind)`
A line that stays until you remove it with `nil` as the text. Up to four per plugin. The same `key` replaces the old text.

```luau client
local ot = require("@opentruck")

ot.every(1, function()
    local me = ot.me()
    if me.speed * 3.6 > 110 then
        ot.ui.banner("speed", `{math.floor(me.speed * 3.6)} km/h, easy!`, "warn")
    else
        ot.ui.banner("speed", nil)
    end
end)
```

### `ot.ui.panel(panel)` *
Your own page in the F2 menu, with buttons and lists. [More](/docs/planned#menus)

## The player's truck

Permission: `telemetry`

### `ot.me()`
The local player: `id`, `name`, `x`, `y`, `z`, `speed`, `throttle`, `brake`, `clutch`, `gear`, `rpm`, `paused`, `ghost`
and `ghostWhy`.

### `ot.onGhostChange(handler)`
Others can drive through you now, or can't any more. The reason is `"server"`, `"paused"`, or `"clearing"` while you still
overlap somebody.

## Aiming and previews

Permission: `world`

### `ot.world.aim(maxDistance)`
Where the player is looking: `x`, `y`, `z`, `normal` and `distance`, or `nil` for the sky. It uses the mouse cursor while
you hold the keys, and the middle of the screen otherwise. 300 metres by default, 1000 at most.

### `ot.world.camera()`
Position, `heading` and `pitch` of the camera.

### `ot.world.preview(model, options)`
Shows a model only this player can see. It follows their aim. Returns `true` and the model's path, which is what
[`ot.props.spawn`](/docs/props#ot-props-spawn) on the server wants.

| Option | What it does |
|---|---|
| `anchor` | `"aim"` follows the aim, `"fixed"` stays at `pose` |
| `pose` | Where to stand when it's fixed |
| `heading` | Turn it, in degrees |
| `lift`, `right`, `ahead` | Shift it, in metres |
| `ground` | `"tilt"` follows the slope, `"upright"` only the height, `"none"` neither |

### `ot.world.previewSet(options)`
Changes only the options you give.

### `ot.world.previewPose()`
Where it is now. Send this to your server side to place the real one.

### `ot.world.previewGround(upright)`
Drops it to the ground once and leaves it there.

### `ot.world.previewClear()`
Removes it.

## Keys

Permission: `input`

### `ot.input.capture(on, label)`
Takes the keyboard and mouse, like opening chat does. The game gets nothing until you give them back with `false`. The
label shows at the top of the screen. `Esc` and `F2` always end it, and you can't block that.

### `ot.onKey(handler)`
A key went down or up while you hold them. You get the key, `down`, and which of `shift`, `ctrl` and `alt` are held.

You can use Q E R F G T X Z C V, 1 to 9, the arrows, Enter, Space, Tab, Backspace, Delete, PageUp, PageDown, Home, End,
the wheel and both mouse buttons. Other letters never reach a plugin, so it can't read what somebody types.

### `ot.onCaptureEnd(handler)`
You lost the keys. The reason is `"esc"`, `"f2"`, `"plugin"`, `"paused"`, `"left"` or `"refused"`.

### `ot.input.capturing()`
Whether you hold them now.

### `ot.input.down(key)`
Whether that key is held.

```luau client
local ot = require("@opentruck")

ot.onMessage(function(msg)
    if msg == "vote" then
        ot.input.capture(true, "Vote: 1 = yes, 2 = no")
    end
end)

ot.onKey(function(key, down)
    if down and (key == "1" or key == "2") then
        ot.net.send({ yes = key == "1" })
        ot.input.capture(false)
    end
end)
```

## Messages

Permission: `net`

### `ot.net.send(msg)`
To your own server side, which gets it in [`ot.onClientMessage`](/docs/server-api#ot-onclientmessage). The same limits as
on the server.

### `ot.onMessage(handler)`
Your server side sent something.

## Camera

Permission: `camera`

The eight driving cameras are `interior`, `chase`, `top`, `roof`, `leanout`, `bumper`, `wheel` and `cinematic`.

### `ot.camera.get()`
The camera now.

### `ot.camera.force(mode)`
Puts the player in that camera and keeps them there. `nil` lets go.

### `ot.camera.allow(modes)`
Only these cameras. `ot.camera.allow({ "interior" })` makes a cab-view-only server. `nil` allows all again. If two plugins
have a list, only cameras on both are allowed.

### `ot.onCameraSwitch(handler)`
The camera changed. You get the new one, the old one, and whether a plugin did it.

## Sleep and breaks

Reading works with `telemetry` or `fatigue`. Changing needs `fatigue`. All times are in game minutes.

### `ot.fatigue.get()`

| Field | What it is |
|---|---|
| `awake` | How long they've been up |
| `limit` | When they get tired. 840 normally, which is 14 hours |
| `sleep` | `"rested"`, `"tiredSoon"`, `"tired"` or `"off"` |
| `sinceBreak`, `breakLeft` | Time since the last break and until the next. Below 0 is overdue |
| `onBreak` | How long this break has lasted |
| `brk` | `"ok"`, `"soon"`, `"overdue"` or `"off"` |

### `ot.fatigue.set(values)`
Sets `awake`, `sinceBreak` or both.

### `ot.fatigue.reset()`
Fully rested, break taken.

### `ot.onFatigueChange(handler)`
`sleep` or `brk` moved to another level. You get the new state and which one it was.
