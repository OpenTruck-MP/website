---
title: Web API for bots and trackers
nav: Web API
description: Let a Discord bot, a company tracker or a stream overlay talk to your opentruck server, in any language.
---

A program outside the server can see who's on, follow the chat, post jobs and kick. You don't need a plugin for it.

## Tokens

Nothing can use the API until you make a token. Type this in the admin page's console:

```sh
api add mybot read,chat
```

The token is in `_api_tokens.txt` in the `layouts` folder. Whoever has it can use it, so treat it like a password.

| Right | What the token can do |
|---|---|
| `read` | See the server, the players with their positions, the jobs, and who joins and leaves |
| `chat` | Read the public chat and write in it |
| `jobs` | Post jobs, and remove the ones it posted |
| `kick` | Kick players |

`api` lists your tokens and `api remove mybot` takes one away. You can also edit the file, the server reads it again a few
seconds later.

## Requests

It's on the same port as the [admin page](/docs/admin#the-admin-page), `http://127.0.0.1:42880/api/v1/`. Send the token in a
header: `Authorization: Bearer <token>`. Answers are JSON. If something is wrong you get an `error` that says what.

By default only programs on the server's PC reach it. It's plain HTTP, so put a proxy with HTTPS in front before you open it to
the internet.

| Request | Right | What you get or send |
|---|---|---|
| `GET server` | `read` | Name, game, how many are on, time of day and whether it rains |
| `GET players` | `read` | Everyone who's on: id, name, player key, role, position, speed in m/s, truck, trailer, cargo and `group` (`0` = none) |
| `GET jobs` | `read` | The [server jobs](/docs/jobs) |
| `GET events` | `read` or `chat` | What happened, see [below](#events) |
| `POST say` | `chat` | `text`, and `name` if somebody says it. Players see `Bob: hello` |
| `POST jobs` | `jobs` | `srcCompany`, `srcCity`, `dstCompany`, `dstCity`, `cargo`, and `hours` and `urgency` if you want. The [name list](/docs/names) has them all. Returns the job's `id` |
| `POST jobs/remove` | `jobs` | `id` |
| `POST kick` | `kick` | `id`, and a `reason` if you want |

Send what a `POST` needs like a web form does. Five requests a second is fine. If you send a lot more, you get a `429` for a moment.

```sh
curl -H "Authorization: Bearer <token>" -d "name=Bob" -d "text=hello" http://127.0.0.1:42880/api/v1/say
```

## Events

`GET events?after=<number>&wait=25` returns everything after that number. If there's nothing new, it waits up to 25 seconds for
something, so you don't have to ask all the time. `last` in the answer is the number for your next request. Without `after` you
only get `last`.

| Type | What's in it |
|---|---|
| `join` | `id`, `name`, `key` |
| `leave` | The same, and a `reason`: `left`, `timeout`, `kicked`, `banned`, `replaced` or `shutdown` |
| `chat` | `id`, `name`, `text` |
| `say` | `text`, a message from the server |

Every event has `seq`, its number, and `time`, in seconds since 1970. Private messages and group chat are never in here. The server keeps the
newest 500, and starts at 1 again after a restart. If your number is higher than that, you get all of them.

This one sends joins and chat to a Discord channel. It needs Node 18 or newer (or Bun), and a webhook from your channel's settings:

```js
const API = "http://127.0.0.1:42880/api/v1/";
const TOKEN = "the token";
const WEBHOOK = "https://discord.com/api/webhooks/...";

async function events(query) {
  const reply = await fetch(API + "events?" + query, { headers: { Authorization: "Bearer " + TOKEN } });
  if (!reply.ok) throw new Error(await reply.text());
  return reply.json();
}

let { last } = await events("");
while (true) {
  try {
    const news = await events(`after=${last}&wait=25`);
    last = news.last;
    for (const e of news.events) {
      const line = { join: `${e.name} joined`, leave: `${e.name} left`, chat: `${e.name}: ${e.text}` }[e.type];
      if (!line) continue;
      await fetch(WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: line, allowed_mentions: { parse: [] } }),
      });
    }
  } catch (error) {
    console.log(error.message);
    await new Promise((done) => setTimeout(done, 5000));
  }
}
```

Save it as `bot.mjs` and start it with `node bot.mjs`. The empty `parse` stops a player named `@everyone` from pinging your
whole Discord. The token needs `read,chat`.
