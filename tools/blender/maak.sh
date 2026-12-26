#!/bin/bash
# tools/blender/maak.sh [naam ...]   met geheugengrens: te veel = alleen Blender stopt, niet de server
cd "$(dirname "$0")"; systemd-run --scope -q -p MemoryMax=4G -p MemorySwapMax=0 nice -n 10 /usr/bin/blender -b --python-exit-code 1 -P gebouwen.py -- "$@"
