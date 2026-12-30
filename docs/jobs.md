---
title: Jobs
nav: Jobs
description: Post freight jobs to every player from a plugin, and find companies near a player.
---

A server job shows up in everyone's freight market with a green `[SERVER JOB]` in front of it. The game works out the pay
from the distance.

Nobody has taken one of these and delivered it in the game yet. If you do, tell me on the Discord!

```luau
local ot = require("@opentruck")

local id, err = ot.jobs.post({
    srcCompany = "sf_port",
    srcCity = "san_francisc",
    dstCompany = "port_la",
    dstCity = "los_angeles",
    cargo = "beverages",
})
if not id then
    ot.log("no job:", err)
end
```

## Post and remove

### `ot.jobs.post(job)`
Puts a job in everyone's market. Returns its id, or `nil` and a reason.

| Field | What it is |
|---|---|
| `srcCompany`, `srcCity` | Where it starts |
| `dstCompany`, `dstCity` | Where it goes |
| `cargo` | What to haul |
| `hours` | Game hours until the offer runs out. Default 72 |
| `urgency` | 0, 1 or 2. Default 2 |
| `income` * | Your own pay for it |

Names are the game's short ones, at most 12 characters, so San Francisco is `san_francisc`. They're all in
the [name list](/docs/names), and the functions below give them to your plugin.

The job goes away when your plugin unloads. If the source company has no offers, there's nothing to replace and the job
won't appear. The picture of the cargo can also be wrong, because it's left over from the offer it replaced.

### `p:offerJob(job)`
The same, but only this player gets it. Returns its id, or `nil` and a reason. They can have 10 of these at a time, and lose
them when they leave.

```luau
local ot = require("@opentruck")

ot.onCommand("apples", function(p)
    local id, err = p:offerJob({
        srcCompany = "sf_port", srcCity = "san_francisc",
        dstCompany = "port_la", dstCity = "los_angeles",
        cargo = "apples",
    })
    p:send(if id then "There's a job for you at the Port of San Francisco" else `No job: {err}`)
end, "- get a job of your own")
```

### `ot.jobs.remove(id)`
Takes a job away, including one an admin posted. The offer stays in the market of players who already have it, but without
the green tag.

### `ot.jobs.list()`
Every job on the server. `owner` is the plugin that posted it, or empty for an admin. `onlyFor` is the player it's for, or
`nil` if everyone has it.

## Find companies

The server knows 2,011 companies in 266 cities, with the cargo each one sends and takes.

### `ot.jobs.nearest(x, z, count, baseOnly)`
The companies closest to a spot, 5 unless you say otherwise. Each one has `company`, `city`, `cityName`, `x`, `y`, `z`,
`dlc` and `distance`. The distance is a straight line in game metres. Times 0.024 is close to road kilometres.

### `ot.jobs.companies(baseOnly)`
All of them. With `true`, only the ones everybody has without buying a map DLC.

### `ot.jobs.cargo(company)`
`{ sends, accepts }`, two lists of cargo names. A job only makes sense if the first company sends what the second takes.

## Example: a job from where you are

```luau
local ot = require("@opentruck")

local function shared(from: { string }, to: { string }): string?
    for _, cargo in from do
        if table.find(to, cargo) then
            return cargo
        end
    end
    return nil
end

ot.onCommand("work", function(p)
    if not p.hasPosition then
        return
    end
    local from = ot.jobs.nearest(p.x, p.z, 1, true)[1]
    if not from then
        return
    end
    for _, to in ot.jobs.companies(true) do
        local cargo = shared(ot.jobs.cargo(from.company).sends, ot.jobs.cargo(to.company).accepts)
        if cargo and to.city ~= from.city then
            ot.jobs.post({
                srcCompany = from.company, srcCity = from.city,
                dstCompany = to.company, dstCity = to.city,
                cargo = cargo,
            })
            ot.say(`New job: {cargo} from {from.cityName} to {to.cityName}`)
            return
        end
    end
end, "- post a job from the company nearest to you")
```

The bundled `job_board` does this better: it picks at random and keeps the distance sensible.

A map DLC company is only there for players who own that DLC. The server can't tell who owns what, so stick to
`baseOnly` unless everyone on your server has the same maps.

## Planned

- `income` * sets [your own pay](/docs/planned#your-own-pay) for a job.
- `ot.onJobStart` *, `ot.onJobDeliver` * and `ot.onJobCancel` * tell you [what happened to it](/docs/planned#job-events).
