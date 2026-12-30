---
title: Props
nav: Props
description: Place barriers, signs and other models in the world for everyone, attach them to trucks, and save them.
---

A prop is a model from the game, placed where every player sees it: cones, barriers, signs, lights.

```luau
local ot = require("@opentruck")

ot.onCommand("cone", function(p)
    local id, err = ot.props.spawn({
        model = "/model/barrier/road/tx_plastic_barrier02.pmd",
        x = p.x + 10,
        y = 0,
        z = p.z,
        ground = true,
        solid = true,
    })
    if not id then
        p:send(`That didn't work: {err}`)
    end
end, "- a barrier 10 m east of you")
```

## Place and change

### `ot.props.spawn(prop)`
Places a model. Returns its id, or `nil` and a reason.

| Field | What it is |
|---|---|
| `model` | Path to the model, ending in `.pmd`. They're all in the [model list](/docs/models), with pictures. Required |
| `x`, `y`, `z` | Position. Required |
| `ground` | `true` puts it on the ground. `y` is then the height above it. Needs a player within 1000 m |
| `heading`, `pitch`, `roll` | Degrees. Heading 0 faces north and turns counter-clockwise |
| `solid` | `true` makes trucks hit it. Only [some models](/docs/models?solid=1) can do that. AI cars still drive through |
| `light` | For models with lights: `"on"`, `"off"`, or `"headlights"` and `"beacons"` to follow the truck it's attached to |
| `attach` | [Ride on a vehicle](#on-a-truck) |
| `save` | `true` keeps it after a restart |
| `layout` | Save it in this [layout](#layouts) |
| `look`, `variant` | Another look or variant of the model |

Players can't move or delete your props. Props you don't save go away when your plugin unloads.

### `ot.props.update(id, changes)`
Changes a prop. Give only the fields you want to change. Updates go out ten times a second, and the prop jumps to each
new spot, so slow movement looks choppy for now.

### `ot.props.remove(id)`
Removes one of yours.

### `ot.props.get(id)`
Any prop on the server, or `nil`.

### `ot.props.list()`
All of them, players' props too. `owner` is the plugin it belongs to. After a restart, use it to find the ones you saved.

A server holds 256 props, and a player's game shows 64 at a time.

### `ot.props.allowed(model)`
Whether players may place that model on this server, see [the model list](/docs/admin#models-players-can-place). Your own
props aren't checked, so use this when a player picks the model.

## Props from players

Players the host [allows](/docs/server-options) can place props without a plugin. Yours can have a say in it.

### `ot.onPropPlace(handler)`
A player places a prop, or moves one of theirs. You get the player and the prop, with `model`, `x`, `y`, `z`, `heading`,
`light` and `solid`. `id` is there when they move one, and `attachedTo` and `part` when it's on a truck.

| Return | What happens |
|---|---|
| Nothing | It's placed |
| `false` | It isn't |
| Text | It isn't, and the player reads the text in chat |
| A table | It's placed with these fields changed, the same ones as in `ot.props.update` |

```luau
local ot = require("@opentruck")

ot.onPropPlace(function(p, prop)
    if p.speed > 5 then
        return "Stop your truck first."
    end
    return { solid = false }
end)
```

If your handler has an error, the prop isn't placed. Props from plugins and layouts don't come through here, and that includes
the ones from `prop_editor`.

## On a truck

Give `attach` to make a prop ride along. Offsets are in metres from the middle of the part.

```luau
local ot = require("@opentruck")

ot.onCommand("beacon", function(p)
    ot.props.spawn({
        model = "/model/barrier/road/tx_plastic_barrier02.pmd",
        x = p.x, y = p.y, z = p.z,
        attach = { player = p, part = "cabin", up = 2, ahead = 0 },
    })
end, "- something silly on your roof")
```

| Field | What it is |
|---|---|
| `player` | The player or their id |
| `part` | `"truck"`, `"cabin"` or `"trailer"` |
| `right`, `up`, `ahead` | Up to 30 m |
| `heading`, `pitch`, `roll` | Degrees, relative to the part |

It goes away when the player leaves. `attach = false` in an update puts it back in the world.

## Layouts

A layout is a file with a set of props, for an event or a roadblock. It's in the server's `layouts` folder as
`<name>.props`, and you can share it with other servers.

### `ot.props.loadLayout(name)`
Puts the layout in the world. Changes you make to its props are saved to the file. Returns how many there are.

### `ot.props.unloadLayout(name)`
Takes them away again. The file stays.

## Find the ground

### `ot.world.raycast(x, z, done, options)`
The height of the ground at a spot. The server has no map, so it asks the game of the nearest player, who has to be
within 1000 m. The answer comes a moment later, in `done`.

```luau
local ot = require("@opentruck")

ot.onCommand("height", function(p)
    ot.world.raycast(p.x + 20, p.z, function(hit, err)
        if hit then
            p:send(`The ground there is at {math.floor(hit.y)} m`)
        else
            p:send(`No idea: {err}`)
        end
    end)
end, "- ground height 20 m east of you")
```

`hit` has `y`, `normal` and `by`, the id of the player whose game answered. `options` takes `top` and `length`, for
looking under a bridge. If you only want a prop on the ground, use `ground = true`.
