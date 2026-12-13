#!/usr/bin/env bash
# build-globe-surface.sh — regenerates the home globe's two detail assets (docs/HOME_SCREEN.md
# § "The globe" → "Surface detail" and "Labels"; read by src/features/deckTower/home/globeData.ts
# → loadGlobeData):
#  - src/features/deckTower/home/globe-surface.json (TopoJSON): big lakes and great rivers;
#  - src/features/deckTower/home/globe-labels.json (plain JSON): the major countries' and
#    cities' names and where to pin them.
#
# Sources, all Natural Earth (public domain; downloaded into a temp dir, never committed):
#  - LAKES: 1:50m lakes over ~4,000 km², salt (alkaline) lakes out.
#  - RIVERS: 1:50m rivers, scalerank ≤ 2 (the ~50 great rivers), centerlines through lakes out.
#  - COUNTRY LABELS: 1:110m admin-0 countries with LABELRANK ≤ 2, plus LABELRANK 3 over 40 M
#    people (44), each pinned at Natural Earth's own label point (LABEL_X / LABEL_Y, placed
#    inside the country's bulk, not its centroid). A few long names are shortened (SHORT_NAMES).
#  - CITY LABELS: 1:50m populated places in two tiers — ALWAYS shown (the megacities) and a BAG
#    drawn from at random per session (the other major cities and a capital for every country;
#    see CITIES below), each with its country (`adm0name`, shortened like the country labels).
#  - ISLAND LABELS: the bigger island cities of the Pacific and Atlantic (and Caribbean), picked by
#    hand (ISLAND_CITIES) from 1:50m populated places — owner, 2026-12-13: "add in labels for the
#    bigger island cities in the pacific and atlantic since there is nothing there anyways". They
#    are pinned like cities but placed LAST, after the countries, so they fill the empty ocean
#    and never hide a label that was there before. The build fails if one is not found.
# Owner, 2026-12-13: "major cities and major countries labels", English, "Major only".
# The lists are written in PRIORITY order (cities by scalerank then population; countries by
# LABELRANK then population; bag and islands by population): HomeGlobe places labels greedily in that order and hides one that
# would overlap a label already placed.
#
# (Until 2026-12-13 this script also built biome tints from RESOLVE Ecoregions 2017; the owner
# dropped them — "i dont like the new colors". Recover it from git history if they come back.)
#
# Simplify: lakes and rivers to 25% like the countries, with spherical weights
# (topojson-simplify), never mapshaper's planar simplify (see globeData.ts's header).
# A final check (d3-geo's geoArea) fails the build if any lake measures over a hemisphere
# (a ring wound the wrong way, which d3 reads as "everything except this polygon").
#
# Usage: bash scripts/build-globe-surface.sh   (from the repo root; needs curl, python3, npx)
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$REPO/src/features/deckTower/home/globe-surface.json"
OUT_LABELS="$REPO/src/features/deckTower/home/globe-labels.json"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
cd "$WORK"

NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
curl -sfL -o ne_lakes.geojson "$NE/ne_50m_lakes.geojson"
curl -sfL -o ne_rivers.geojson "$NE/ne_50m_rivers_lake_centerlines.geojson"
curl -sfL -o ne_countries.geojson "$NE/ne_110m_admin_0_countries.geojson"
curl -sfL -o ne_places50.geojson "$NE/ne_50m_populated_places_simple.geojson"

python3 -I - "$OUT_LABELS" <<'EOF'
import json, math, re, sys

def km2(g):
    """Rough planar area of a lake's exterior rings, km² (for the size cut only)."""
    tot = 0
    for p in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]):
        r = p[0]
        a = sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))
        tot += abs(a) / 2 * math.cos(math.radians(r[0][1])) * 111 * 111
    return tot

def fc(features):
    return {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {}, "geometry": f["geometry"]} for f in features]}

lakes = json.load(open("ne_lakes.geojson"))["features"]
json.dump(fc([f for f in lakes if km2(f["geometry"]) > 4000 and f["properties"].get("featurecla") != "Alkaline Lake"]), open("lakes.geojson", "w"))
rivers = json.load(open("ne_rivers.geojson"))["features"]
json.dump(fc([f for f in rivers if f["properties"]["scalerank"] <= 2 and f["properties"].get("featurecla") == "River"]), open("rivers.geojson", "w"))

# LABELS: [name, lon, lat] for a country and [name, lon, lat, country] for a city (its admin-0
# name, shortened the same way; the city pin's label prints it after the city), in priority order
# (see the header). Coordinates to 0.01°
# (~1 km, far under a pixel at the globe's ~7 km/px).
SHORT_NAMES = {
    "United States of America": "United States",
    "Dem. Rep. Congo": "DR Congo",
    "Congo (Kinshasa)": "DR Congo",  # the places file's name for it
    "Hong Kong S.A.R.": "Hong Kong",
    "The Bahamas": "Bahamas",
    "The Gambia": "Gambia",
    "Macau S.A.R": "Macau",
    "Guinea Bissau": "Guinea-Bissau",
    "Congo (Brazzaville)": "Congo",
    "eSwatini": "Eswatini",
    "Aland": "Åland",
    "Curacao": "Curaçao",
    "Federated States of Micronesia": "Micronesia",
    "Svalbard and Jan Mayen Islands": "Svalbard",
    "Saint Vincent and the Grenadines": "St Vincent",
    "Antigua and Barbuda": "Antigua",
    "Saint Kitts and Nevis": "St Kitts & Nevis",
    "Bosnia and Herzegovina": "Bosnia",
    "Trinidad and Tobago": "Trinidad & Tobago",
    "Turks and Caicos Islands": "Turks & Caicos",
    "Central African Republic": "CAR",
    "Sao Tome and Principe": "São Tomé & Príncipe",
}
def tidy(name):
    return re.sub(r"\s+", " ", name).strip()
def short(name):
    return SHORT_NAMES.get(tidy(name), tidy(name))

countries = [f["properties"] for f in json.load(open("ne_countries.geojson"))["features"]]
countries = [c for c in countries if c["LABELRANK"] <= 2 or (c["LABELRANK"] == 3 and c["POP_EST"] > 40e6)]
countries.sort(key=lambda c: (c["LABELRANK"], -c["POP_EST"]))
# CITIES, two tiers (owner, 2026-12-13: "another tier of cities that will be in a bag and then
# selected to be shown randomly … all the really major cities should be shown all the time" …
# "at least one city from every country in that bag"), all from 1:50m populated places:
#  - ALWAYS ("cities"): Natural Earth's top rank (scalerank 0), plus a rank-1 city over
#    ALWAYS_POP (Buenos Aires, Ōsaka, Manila, Seoul);
#  - the BAG ("bag"): the rest of ranks 1–2, plus each country's capital (`adm0cap`; its biggest
#    city where none is marked) when no city of that country is in either tier yet, so every
#    country has one. The client draws from the bag per session, keeping it sparse (globeData →
#    `drawCityBag`).
# An island city (below) is in neither tier.
ALWAYS_POP = 9e6
# Natural Earth typos, and local or dated names English uses differently.
CITY_RENAME = {"Shenyeng": "Shenyang", "Xian": "Xi'an", "København": "Copenhagen", "Nur-Sultan": "Astana", "Makkah": "Mecca"}
# A country's capital where Natural Earth marks none (`adm0cap` unset), and "countries" that are
# not places to pin a city (a research station; a camp).
CAPITAL_FIX = {"South Sudan": "Juba"}
NO_CITY = {"Antarctica", "Western Sahara"}
places = [f["properties"] for f in json.load(open("ne_places50.geojson"))["features"]]
def is_always(p):
    return p["scalerank"] == 0 or (p["scalerank"] == 1 and p["pop_max"] >= ALWAYS_POP)
cities = sorted([p for p in places if is_always(p)], key=lambda p: (p["scalerank"], -p["pop_max"]))
# The island cities: (Natural Earth name, its adm0name — several names repeat, e.g. Hamilton NZ /
# Bermuda, San Juan Argentina / Puerto Rico). ISLAND_RENAME fixes a dated name.
ISLAND_CITIES = [
    # Pacific
    ("Honolulu", "United States of America"), ("Wellington", "New Zealand"), ("Port Moresby", "Papua New Guinea"),
    ("Suva", "Fiji"), ("Papeete", "French Polynesia"), ("Agana", "Guam"), ("Nouméa", "New Caledonia"),
    ("Honiara", "Solomon Islands"), ("Apia", "Samoa"), ("Port Vila", "Vanuatu"), ("Nuku'alofa", "Tonga"),
    ("Tarawa", "Kiribati"), ("Majuro", "Marshall Islands"),
    # Atlantic and Caribbean
    ("San Juan", "Puerto Rico"), ("Havana", "Cuba"), ("Santo Domingo", "Dominican Republic"), ("Kingston", "Jamaica"),
    ("Las Palmas", "Spain"), ("Nassau", "The Bahamas"), ("Funchal", "Portugal"), ("Reykjavík", "Iceland"),
    ("Malabo", "Equatorial Guinea"), ("Praia", "Cape Verde"), ("São Tomé", "Sao Tome and Principe"),
    ("Ponta Delgada", "Portugal"), ("Hamilton", "Bermuda"), ("Nuuk", "Greenland"), ("Stanley", "Falkland Islands"),
]
ISLAND_RENAME = {"Agana": "Hagåtña"}
places50 = [f["properties"] for f in json.load(open("ne_places50.geojson"))["features"]]
islands = []
for name, adm0 in ISLAND_CITIES:
    hit = [p for p in places50 if tidy(p["name"]) == name and tidy(p["adm0name"]) == adm0]
    if len(hit) != 1:
        sys.exit(f"island city {name} ({adm0}): {len(hit)} matches in 1:50m places")
    islands.append(hit[0])
islands.sort(key=lambda p: -p["pop_max"])
island_ids = {p["ne_id"] for p in islands}
bag = [p for p in places if not is_always(p) and p["scalerank"] <= 2 and p["ne_id"] not in island_ids]
covered = {p["adm0name"] for p in cities + bag + islands}
for adm0 in sorted({p["adm0name"] for p in places} - covered - NO_CITY):
    mine = [p for p in places if p["adm0name"] == adm0]
    bag.append(max(mine, key=lambda p: (p["adm0cap"] == 1 or tidy(p["name"]) == CAPITAL_FIX.get(adm0), p["pop_max"])))
bag.sort(key=lambda p: -p["pop_max"])
def city(p, rename=CITY_RENAME):
    name = tidy(p["name"])
    return [rename.get(name, name), round(p["longitude"], 2), round(p["latitude"], 2), short(p["adm0name"])]
labels = {
    "countries": [[short(c["NAME"]), round(c["LABEL_X"], 2), round(c["LABEL_Y"], 2)] for c in countries],
    "cities": [city(p) for p in cities],
    "bag": [city(p) for p in bag],
    "islands": [city(p, ISLAND_RENAME) for p in islands],
}
with open(sys.argv[1], "w") as out:
    json.dump(labels, out, ensure_ascii=False, separators=(",", ":"))
print(f"labels: {len(labels['countries'])} countries, {len(labels['cities'])} cities, {len(labels['bag'])} in the bag, {len(labels['islands'])} islands")
EOF

TS="npx -y -p topojson-server@3"
TSIMP="npx -y -p topojson-simplify@3.0.3"
TC="npx -y -p topojson-client@3"
$TS geo2topo lakes=lakes.geojson rivers=rivers.geojson > water-raw.json
$TSIMP toposimplify -S 0.25 water-raw.json | $TC topoquantize 1e5 > "$OUT"

# The winding check, with the repo's own d3-geo.
cd "$REPO"
node --input-type=module -e '
import fs from "fs";
import { geoArea } from "d3-geo";
import * as topo from "topojson-client";
const t = JSON.parse(fs.readFileSync(process.argv[1]));
let bad = 0;
for (const f of topo.feature(t, t.objects.lakes).features) {
    const g = f.geometry;
    if (!g) continue;
    for (const p of g.type === "Polygon" ? [g.coordinates] : g.coordinates) {
        if (geoArea({ type: "Polygon", coordinates: [p[0]] }) > 2 * Math.PI) bad++;
    }
}
if (bad) { console.error(`${bad} inverted lake(s)`); process.exit(1); }
console.log("winding OK");
' "$OUT"
ls -la "$OUT" "$OUT_LABELS"
