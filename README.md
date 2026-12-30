# opentruck website

The code for [opentruck.xyz](https://opentruck.xyz): the front page, the docs and the dev log. The downloads site is separate and isn't in here.

It runs on Bun with Express and Handlebars. The pages have no JavaScript, except the live map.

## Run it

```
bun install
bun run dev
```

Then open http://localhost:3680/. `dev` shows drafts and reads posts again on every request, `bun start` doesn't.

## Settings

Copy `.env.example` to `.env`. Everything in it is optional.

Behind a reverse proxy on another machine, set `TRUST_PROXY` to its address. The default only trusts one on the same machine.

## Fix the docs

The pages are in `docs/`. If something isn't in the game yet, put ` *` after its name.

To check them, clone [plugins](https://github.com/OpenTruck-MP/plugins) and [shared](https://github.com/OpenTruck-MP/shared) next to this repo, then:

```
bun run check-docs
bun run typecheck
```

`check-docs` compares the docs with the real plugin API and looks for dead links. It also type-checks the samples if you ran `tools\fetch_luau_analyze.ps1` in the plugins repo (Windows only). If your folders are somewhere else, set `PLUGINS_DIR`, `SHARED_DIR` and `LUAU_ANALYZE`.

## The model list

`/docs/models` reads `data/models.tsv`, one line per model. The pictures aren't in the repo because there are about 700 MB of them. Without them the page works, but every model says "No picture". Set `MODEL_ICONS_DIR` if yours are somewhere else than `model-icons/`.

## The name list

`/docs/names` reads `data/names.tsv`: the cities, companies and cargo jobs can use, and which ones go together. It comes from the game's files, so it needs a new one when a map DLC comes out.

## The live map

`/map` shows the servers that send their players to `POST /api/map`, which every server does unless it runs with `--public-map off`. Nothing is saved.

A server's ID is in this site's log when it first shows up. Put it in `map-servers.json` to give it a badge or to block it. It works right away:

```json
{ "official": ["0123456789ab"], "verified": [], "blocked": [] }
```

To try it, start a game server with `--public-map http://localhost:3680/api/map`.

The roads and company logos aren't in this repo because they come from the game's files. `scripts/make-map.sh` makes them on Linux or in WSL, from a game you own:

```
scripts/make-map.sh setup
scripts/make-map.sh ats "<American Truck Simulator folder>" map-tiles
scripts/make-map.sh ets2 "<Euro Truck Simulator 2 folder>" map-tiles
bun run map-cities
```

It runs [truckermudgeon/maps](https://github.com/truckermudgeon/maps) and only reads the game folder. Run it again after a map DLC or a game update, and copy `map-tiles/` to the server by hand. Without that folder the map has just the cities and players. The last command updates the city names, those are in the repo.

## Player count and jobs

The mod sends `POST /api/stats` once a minute while someone is on a server, and when they finish a job. The front page shows the totals. Finished jobs are in `stats.sqlite` (`STATS_FILE`), so back that up.

## Write a post

Add `posts/<slug>.md` with a `title`, `description`, `date` and `tags` at the top, like the ones already there. `draft: true` hides it. The file name is the address, so don't rename a post once it's up.

## Where things are

- `src/content.ts`: the progress list and the questions on the front page
- `src/competitors.ts`: the comparison page
- `team.json`: the team page. Made from a private list with `bun run team` in `client-site`, so edits here get overwritten
- `views/` and `public/`: the pages, the CSS and the images

## License

GPL v3, see [LICENSE](LICENSE). The fonts are Libre Franklin and Overpass Mono (OFL).
