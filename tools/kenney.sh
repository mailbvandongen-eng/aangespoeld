#!/bin/bash
# Haal een Kenney-pakket (CC0) binnen: tools/kenney.sh <slug> <doelmap>
set -e
slug=$1; doel=$2; mkdir -p "$doel"; cj=$(mktemp)
pag=$(curl -sL -A "Mozilla/5.0" -c $cj -b $cj -o /tmp/kpag.html -w "%{url_effective}" https://kenney.nl/assets/$slug)
id=$(grep -oE "data-download-id='[0-9a-f]+'" /tmp/kpag.html | head -1 | cut -d"'" -f2)
url=$(curl -sL -A "Mozilla/5.0" -b $cj -e "$pag" -H "Origin: https://kenney.nl" https://kenney.nl/download-link/$id | sed -E 's/.*"url":"([^"]+)".*/\1/; s#\\/#/#g')
curl -sL -A "Mozilla/5.0" -b $cj -e "$pag" -o "$doel/$slug.zip" "$url"
cd "$doel" && python3 -I -m zipfile -e "$slug.zip" "$slug" && echo "ok $slug $(du -sh $slug | cut -f1)"
