---
title: Let players join with just your domain
nav: Use your own domain
description: Add one SRV record to your DNS, and players join your opentruck server with example.com, without a port. With steps for Cloudflare, Namecheap, Porkbun and GoDaddy.
---

> This needs the next release of the client. Versions before it ignore the record and always use port 42870.

With an SRV record, players type `example.com` and end up on your server, whatever machine and port it's on. If you move the
server later, you change the record and nobody has to type anything new. Minecraft does the same thing.

You need a domain, and a server that people can already [join by its address](/docs/host#let-people-in). The record only says where
the server is. The port still has to be forwarded.

## The record

```sh
_opentruck._udp.example.com.  300  IN  SRV  0 5 42871 play.example.com.
```

| Part | Here | What it means |
|---|---|---|
| Name | `_opentruck._udp.example.com` | Always `_opentruck._udp.` and then what players type |
| TTL | `300` | How many seconds others may remember the answer |
| Priority | `0` | The lowest number is tried first. Only matters with more than one record |
| Weight | `5` | Picks between records with the same priority. A higher one is picked more often |
| Port | `42871` | The [port](/docs/server-options#option-port) of your server |
| Target | `play.example.com` | The machine it runs on. A name, never an IP |

The target needs its own `A` record with the IP of the server. So there are two records:

```sh
play.example.com.             300  IN  A    203.0.113.7
_opentruck._udp.example.com.  300  IN  SRV  0 5 42871 play.example.com.
```

## Add it at your DNS provider

Do this where your domain's nameservers are. That isn't always the shop you bought it from. Make the `A` record for `play` first.

### Cloudflare

Open your domain, then DNS, Records, Add record.

| Field | Value |
|---|---|
| Type | `SRV` |
| Name | `_opentruck._udp` |
| Priority, Weight | `0`, `5` |
| Port | `42871` |
| Target | `play.example.com` |

The `A` record of `play` has to be "DNS only", with the grey cloud. With the orange one, the name leads to Cloudflare, and that doesn't
pass on game traffic.

### Namecheap

Domain List, Manage, Advanced DNS, Add New Record, SRV Record.

| Field | Value |
|---|---|
| Service | `_opentruck` |
| Protocol | `_udp` |
| Priority, Weight | `0`, `5` |
| Port | `42871` |
| Target | `play.example.com` |

For a subdomain like `trucks.example.com`, write `_udp.trucks` as the protocol.

### Porkbun

Open the DNS records of your domain. Weight, port and target go into one field.

| Field | Value |
|---|---|
| Type | `SRV - Service record` |
| Host | `_opentruck._udp` |
| Answer | `5 42871 play.example.com` |
| Priority | `0` |

### GoDaddy

Open the DNS settings of your domain, add a record and pick SRV.

| Field | Value |
|---|---|
| Service | `_opentruck` |
| Protocol | `_udp` |
| Name | `@`, or the subdomain players type |
| Value or Target | `play.example.com` |
| Port | `42871` |
| Priority, Weight | `0`, `5` |

## Check it

On Windows:

```sh
nslookup -type=SRV _opentruck._udp.example.com
```

You should see your port and target:

```sh
_opentruck._udp.example.com     SRV service location:
          priority       = 0
          weight         = 5
          port           = 42871
          svr hostname   = play.example.com
```

On Linux or a Mac, `dig +short SRV _opentruck._udp.example.com` prints `0 5 42871 play.example.com.`

The server can check it too. Type `domain example.com` in its [console](/docs/admin#commands), and it says where players land
and if the port is the one it runs on. It does that by itself at the start if your
[`--map-address`](/docs/server-options#option-map-address) is a domain without a port.

Then join with only the domain. The Console page under `F2` says what it found, like `example.com is play.example.com:42871 (SRV)`.

## When it doesn't work

| What's wrong | Fix |
|---|---|
| "Non-existent domain" | The name is off. It's `_opentruck._udp`, with both underscores, and not `_tcp` |
| The name has your domain in it twice | Many providers add the domain by themselves. Leave it out of the name |
| The target is an IP | It has to be a name with an `A` record |
| The record is right, but nobody gets in | Try the target and port by hand, like `play.example.com:42871`. If that fails too, it's the [port forward](/docs/host#if-nobody-can-join) |
| It works with the port, but not without | A port was typed somewhere. Then the record isn't used. Leave the port empty |
| You changed it, and people still land on the old one | Their PC remembers the old answer until the TTL is over. `ipconfig /flushdns` clears it on Windows |

## Examples

Two servers on one PC, each with its own name:

```sh
_opentruck._udp.ats.example.com.   300  IN  SRV  0 5 42870 play.example.com.
_opentruck._udp.ets2.example.com.  300  IN  SRV  0 5 42871 play.example.com.
```

A backup that's only used when the first one doesn't answer:

```sh
_opentruck._udp.example.com.  300  IN  SRV   0 5 42870 play.example.com.
_opentruck._udp.example.com.  300  IN  SRV  10 5 42870 backup.example.com.
```

Give the backup the same `_server.key` as the first one. It's in the `layouts` folder. Players' games remember that key, and with
another one they stop and ask if this is still your server.

Moving to a new machine: set the TTL to 300 a day before, copy the whole `layouts` folder over, start the new server, then change
the target. The folder has the server's key, your roles and your bans.

## How the client looks it up

If you write a tool that takes server addresses, please do the same:

1. An IP, or an address with a port, is used as it is.
2. For a domain without a port, look up `_opentruck._udp.<domain>`. Use the lowest priority first, and let the weight pick between equal
   ones. If a server doesn't answer, take the next.
3. Without a record, or when the lookup fails, use the domain itself with port 42870.
