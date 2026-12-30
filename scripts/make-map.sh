#!/usr/bin/env bash
# Makes the road map for /map out of the game's own files. Linux or WSL, no root needed.
#
#   scripts/make-map.sh setup                      get the tools (once, about 3 GB in ~/opentruck-map)
#   scripts/make-map.sh ats  <game folder> <out>   writes <out>/ats.pmtiles (roads), ats-icons.* (company logos), ats-cities.json
#   scripts/make-map.sh ets2 <game folder> <out>   the same for ETS2
#
# The game folder is only read. The map shows the DLCs that are installed there.
# The work is done by https://github.com/truckermudgeon/maps (GPL-3.0). We only run it, none of its code is in here.
set -euo pipefail

MAPS_COMMIT=ac1991128fbac444c581bc67fc9a9da126b40004
WORK=${OT_MAP_WORK:-$HOME/opentruck-map}
export MAMBA_ROOT_PREFIX=$WORK/mamba
# no Windows programs from WSL's PATH
export PATH=$WORK/env/bin:$WORK/bin:/usr/bin:/bin

setup() {
    mkdir -p "$WORK/bin"
    if [ ! -x "$WORK/bin/micromamba" ]; then
        curl -fL --retry 3 -o "$WORK/bin/micromamba.part" \
            https://github.com/mamba-org/micromamba-releases/releases/latest/download/micromamba-linux-64
        chmod +x "$WORK/bin/micromamba.part"
        mv "$WORK/bin/micromamba.part" "$WORK/bin/micromamba"
    fi
    [ -x "$WORK/env/bin/tippecanoe" ] ||
        micromamba create -y -q -p "$WORK/env" -c conda-forge 'nodejs>=24.13,<25' tippecanoe gxx_linux-64 make python git
    if [ ! -d "$WORK/maps/.git" ]; then
        git clone -q https://github.com/truckermudgeon/maps.git "$WORK/maps"
    fi
    cd "$WORK/maps"
    git checkout -q "$MAPS_COMMIT"
    git submodule update -q --init --recursive
    export CC=x86_64-conda-linux-gnu-gcc CXX=x86_64-conda-linux-gnu-g++
    npm install --no-audit --no-fund
    PATH=$PATH:$WORK/maps/node_modules/.bin npm run build -w packages/clis/parser
    echo "tools are ready in $WORK"
}

make_map() { # <ats|ets2> <usa|europe> <game folder> <out folder>
    [ -f "$3/base.scs" ] || { echo "no base.scs in $3" >&2; exit 1; }
    mkdir -p "$4" "$WORK/$1"
    local out
    out=$(cd "$4" && pwd)
    export TMPDIR=$WORK/tmp  # on the same disk as the output: the generator moves its file from here to there
    mkdir -p "$TMPDIR"
    export NODE_OPTIONS=--max-old-space-size=6144
    cd "$WORK/maps"
    rm -rf "$WORK/$1/parsed" "$WORK/$1/tiles"
    npx parser -i "$3" -o "$WORK/$1/parsed"
    npx generator map -m "$2" -i "$WORK/$1/parsed" -o "$WORK/$1/tiles"
    npx generator spritesheet -m "$2" -i "$WORK/$1/parsed" -o "$WORK/$1/tiles"
    cp "$WORK/$1/parsed/$2-cities.json" "$out/$1-cities.json"  # for bun run map-cities
    cp "$WORK/$1/tiles/sprites.json" "$out/$1-icons.json"
    cp "$WORK/$1/tiles/sprites.png" "$out/$1-icons.png"
    cp "$WORK/$1/tiles/$1.pmtiles" "$out/$1.pmtiles.part"
    mv "$out/$1.pmtiles.part" "$out/$1.pmtiles"
    ls -l "$out/$1"*
}

case "${1:-}" in
setup) setup ;;
ats) make_map ats usa "${2:?game folder}" "${3:?out folder}" ;;
ets2) make_map ets2 europe "${2:?game folder}" "${3:?out folder}" ;;
*) sed -n '2,10p' "$0"; exit 1 ;;
esac
