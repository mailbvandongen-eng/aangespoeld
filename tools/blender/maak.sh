#!/bin/bash
# tools/blender/maak.sh [naam ...]      nieuwe gebouwen (gebouwen.py)
# tools/blender/maak.sh -o [naam ...]   oudere modellen opknappen (opknappen.py)
# met geheugengrens: te veel = alleen Blender stopt, niet de server
cd "$(dirname "$0")"; P=gebouwen.py; [ "$1" = "-o" ] && P=opknappen.py
systemd-run --scope -q -p MemoryMax=4G -p MemorySwapMax=0 nice -n 10 /usr/bin/blender -b --python-exit-code 1 -P $P -- "$@"
