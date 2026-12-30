---
title: Join a server and play
nav: Join and play
description: Install opentruck, join a server, use chat and the F2 menu, and know what a server can do on your PC.
---

Get opentruck from the [downloads page](/downloads). If you get stuck, ask on the [Discord](https://discord.gg/DreXjtKJt3).

## What you need

- American Truck Simulator on Steam, on Windows.
- Game version 1.62.3.2, 1.61.3.18 or 1.61.3.1. On a version it doesn't know, the mod turns its game features off and
  leaves the game alone. The [progress page](/progress) lists the versions being worked on.

Euro Truck Simulator 2 is ported, but nobody has run it in the game yet.

## Install it

1. Close the game.
2. Download `opentruck_setup.exe` from the [downloads page](/downloads) and run it. It finds the game
   through Steam and asks for the name you want above your truck.
3. Start the game. It shows a message about the SDK, which it does for every plugin. Click OK.
4. Load your profile. If the installer set a server, you join it by yourself.

Windows may say it "protected your PC", because the setup isn't signed. Antivirus programs can also be suspicious of the
mod, since it draws inside the game. If yours blocks it, ask on the Discord before you allow anything.

After that, the mod updates itself.

## The F2 menu

Press `F2` in the game to open or close it.

| Page | What it's for |
|---|---|
| Servers | Pick a server and join it |
| Players | Who's on the server |
| Settings | Your name, updates, log uploads |
| Report problem | Send a bug report, with your logs if you want |

## Chat

Press `Y` to type, `Enter` to send and `Esc` to close it.

| Command | What it does |
|---|---|
| `/msg <player> <text>` | Private message. `/w` and `/pm` work too |
| `/list` | Who's online |
| `/report <player> <what they did>` | Tells the people who run the server |
| `/help` | Every command, including the ones this server added |

### Groups

Driving with friends? Make a group, and you get a chat that only you can read.

| Command | What it does |
|---|---|
| `/group invite <player>` | Asks someone into your group. If you don't have one, this starts it |
| `/group join` | Accepts the newest invite. They last two minutes |
| `/g <text>` | Writes to your group |
| `/group` | Who's in it |
| `/group kick <player>` | Takes someone out, only for the leader |
| `/group leave` | Leaves |

If your game crashes, your place is kept for ten minutes. A group ends when only one player is left. The people who run the server
can read group chat and private messages.

### How fast you can write

You can send five lines in a row. After that it's one every 1.5 seconds.

## When a server wants to run plugins

Some servers send small plugins to your game, for a menu or a warning on screen. Before any of them run, a window lists
each plugin and what it may do. Pick **Join with plugins** or **Leave server**.

Your answer is remembered for that server. If it adds a plugin or asks for a new permission, you're asked again. A new
version of the same plugin doesn't ask.

These plugins can't read your files, reach the internet or see what you type. [Client plugins](/docs/client-plugins)
lists every permission.

## Good to know

- **Paused players are ghosts.** Pause the game and everyone drives through you until you're back and clear of other
  trucks. Some servers have places where everyone is a ghost.
- **The roads may be empty of AI cars.** Each game makes up its own traffic, so it's off on a server unless the owner turns
  it on. Shared traffic, where everyone sees the same cars, is being tested.
- **The server sets the clock and the weather.** Your save keeps its own day counter.
- **Jobs marked `[SERVER JOB]`** come from the server. Nobody has taken one and delivered it yet, so tell me how it goes!

## What it sends

While `upload_logs` is on, the mod sends its log to the opentruck site, at most every five minutes. Your Windows user
name and PC name are taken out first. Your player name, your player key's ID, chat you could see and some positions on the map
are in it. The [privacy page](/privacy) has the whole list. It's on by default during testing, and you can turn it off in
F2, Settings.

You're also on the [live map](/map) while you play, and the site counts players and finished jobs. **Live map and stats** in F2,
Settings has three choices:

| Choice | What it does |
|---|---|
| On | Shows your name and truck on the map and counts you. This is the default |
| Minimal | Only counts you and your finished jobs |
| Off | Sends nothing |

The [privacy page](/privacy) has the details.

## Your player key

Servers know you by a key the mod made on your PC, and your roles belong to it. To keep it on another PC, press
**Export key** in F2, Settings. That saves a file to your Documents folder. On the other PC, put the path of that file into the
same page and press **Import**. Don't give the file to anyone, they could play as you.

If you have an account on [client.opentruck.xyz](https://client.opentruck.xyz/account), press **Link account** on the same page
to add your key to it. Your browser opens and asks for the 4 digits the game shows.

## Settings file

Everything is in `%LOCALAPPDATA%\opentruck\config.ini`. The ones you may want to change by hand:

| Setting | What it does |
|---|---|
| `server` | Address of the server to join |
| `port` | Its port, normally `42870` |
| `name` | The name above your truck |
| `autoconnect` | `1` joins as soon as your profile loads |
| `upload_logs` | `0` stops the log uploads |
| `public_map` | `on`, `minimal` or `off`, see [What it sends](#what-it-sends) |

## Remove it

Close the game and run `opentruck_setup.exe --uninstall`. Your settings and player key stay, unless you add `--purge`.
