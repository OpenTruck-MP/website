---
title: Host a server
nav: Host a server
description: Start an opentruck server on Windows or Linux, let friends in, and check that it works.
---

The server is one program. It doesn't need the game installed, and nobody has to approve it.

## On Windows

1. Download the server zip from the [downloads page](/downloads) and unzip it.
2. Double-click `start_server.cmd`.
3. Allow it through Windows Firewall when Windows asks.

A window opens and logs who joins and leaves. `Ctrl+C` stops the server.

The first start makes `server_config.toml`. Open it in Notepad to change the name and the other
[options](/docs/server-options), then start the server again.

## On Linux

The live test server runs on Ubuntu. There's no Linux download yet, so you build it from the source:

```sh
git clone --recursive https://github.com/OpenTruck-MP/server
cd server
bash tools/linux/server.sh build
./build/server/opentruck_server --bind 0.0.0.0 --name "My server"
```

It makes `server_config.toml` next to it on the first start, for your [settings](/docs/server-options).

You need `g++`, `cmake`, `curl` and `python3`. The script downloads the other libraries by itself.
For plugins that [use the web](/docs/bundled-plugins#let-a-plugin-use-the-web), install `libcurl4-openssl-dev` before you build.

The example plugins are in the [plugins repo](https://github.com/OpenTruck-MP/plugins). Copy the ones you want into
`build/server/plugins`.

## Let people in

Players on your own network join with your PC's local address, like `192.168.1.20`.

For everyone else, forward **UDP port 42870** on your router to the PC the server runs on, and give them your public
address.

To let them type just `example.com`, see [use your own domain](/docs/domain).

Players put the address in as `server` in their [config.ini](/docs/playing#settings-file).

> The game traffic isn't encrypted, and there's no server password. A plugin can check names and addresses with
> [`ot.onJoinRequest`](/docs/server-api#ot-onjoinrequest).

## If nobody can join

| What happens | Check |
|---|---|
| Works on your PC, nobody else gets in | The server is on `127.0.0.1`. Put `bind = "0.0.0.0"` in `server_config.toml`, or start it with `--bind 0.0.0.0` |
| Works at home, friends elsewhere can't | The port forward. It has to be UDP |
| "Server full" | Raise [`max`](/docs/server-options#option-max). The default is 32 |
| A player is refused right away | ATS and ETS2 players can't mix. An ETS2 server needs `game = "ets2"` |

## How many players?

I can't promise a number yet. It has only had a handful of real players at once. 30 or more is the goal.
