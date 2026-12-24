# -*- coding: utf-8 -*-
"""Проверка целостности данных и оболочки приложения klev-by.

Запуск: python tools/validate.py (из корня проекта).
Скрипт не требует зависимостей и используется в GitHub Actions.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
errors = []


def fail(msg):
    errors.append(msg)


def read(rel):
    path = os.path.join(ROOT, rel)
    with open(path, encoding="utf-8-sig") as f:
        return f.read()


def between(text, start, end="]"):
    i = text.index(start)
    j = text.rindex(end)
    return text[i:j + len(end)]


def load_fish():
    text = read("js/data-fish.js")
    data = json.loads(between(text, "["))
    if not isinstance(data, list):
        fail("data-fish.js: FISH is not a list")
        return []
    ids = set()
    for f in data:
        fid = f.get("id")
        if not fid:
            fail("data-fish.js: fish without id: %r" % (f.get("name"),))
            continue
        if fid in ids:
            fail("data-fish.js: duplicate fish id %s" % fid)
        ids.add(fid)
        for key in ("name", "latin", "family", "group"):
            if not f.get(key):
                fail("data-fish.js: %s has no %s" % (fid, key))
        if f.get("group") not in ("predator", "peaceful", "bottom", "salmonid", "invasive", "sturgeon", "other"):
            fail("data-fish.js: %s has unknown group %r" % (fid, f.get("group")))
    return data


def load_waters():
    text = read("js/data-waters.js")
    arr = between(text, "[")
    arr = re.sub(r'(?m)^(\s+)([A-Za-z_]\w*):', lambda m: m.group(1) + '"' + m.group(2) + '":', arr)
    arr = re.sub(r',(\s*[}\]])', r'\1', arr)
    try:
        data = json.loads(arr)
    except Exception as e:
        fail("data-waters.js: cannot parse: %s" % e)
        return []
    ids = set()
    for w in data:
        wid = w.get("id")
        if not wid:
            fail("data-waters.js: water without id")
            continue
        if wid in ids:
            fail("data-waters.js: duplicate water id %s" % wid)
        ids.add(wid)
        for key in ("name", "type", "lat", "lon"):
            if w.get(key) in (None, ""):
                fail("data-waters.js: %s has no %s" % (wid, key))
        if not (-90 <= w.get("lat", 0) <= 90 and -180 <= w.get("lon", 0) <= 180):
            fail("data-waters.js: %s has invalid coordinates" % wid)
        if not isinstance(w.get("fish", []), list):
            fail("data-waters.js: %s fish is not a list" % wid)
        for key in ("depth", "avgDepth", "spotDepth"):
            if w.get(key) is not None:
                val = w.get(key)
                if isinstance(val, bool) or not isinstance(val, (int, float)) or val < 0 or val > 100:
                    fail("data-waters.js: %s has invalid %s %r" % (wid, key, val))
        enums = {
            "flow": {"стоячая", "слабое", "заметное"},
            "clarity": {"прозрачная", "средняя", "мутная"},
            "vegetation": {"нет", "подводная трава", "тростник и рогоз", "кувшинки", "ряска", "смешанная"},
            "bottom": {"ил", "песчано-илистое", "песок", "камень", "глина"},
            "level": {"низкий", "обычный", "высокий", "прибывает", "падает"},
        }
        for key, allowed in enums.items():
            val = w.get(key)
            if val not in (None, "") and val not in allowed:
                fail("data-waters.js: %s has unknown %s %r" % (wid, key, val))
    return data


def parse_nums(raw):
    vals = []
    for part in raw.split(","):
        part = part.strip()
        if not part:
            continue
        try:
            vals.append(float(part))
        except ValueError:
            return None
    return vals


def load_model(fish_ids, groups):
    text = read("js/data-model.js")
    profiles = {}
    m = re.search(r"window\.TIME_PROFILES\s*=\s*\{(.*?)\n\};", text, re.S)
    if not m:
        fail("data-model.js: TIME_PROFILES not found")
    else:
        for name, arr in re.findall(r"(\w+):\s*\[([^\]]+)\]", m.group(1)):
            vals = [v.strip() for v in arr.split(",") if v.strip()]
            profiles[name] = vals
            if len(vals) != 24:
                fail("data-model.js: TIME_PROFILES.%s has %d hours (expected 24)" % (name, len(vals)))
            for v in vals:
                try:
                    float(v)
                except ValueError:
                    fail("data-model.js: TIME_PROFILES.%s has non-number %r" % (name, v))
    if not re.search(r"window\.SOLUNAR_MODEL\s*=\s*\{[^}]*big:\s*[0-9.]+", text, re.S):
        fail("data-model.js: SOLUNAR_MODEL not found")
    m = re.search(r"window\.SPECIES_MODEL\s*=\s*\{(.*?)\n\};", text, re.S)
    model_ids = set()
    if not m:
        fail("data-model.js: SPECIES_MODEL not found")
    else:
        blocks = re.split(r'\n  "?([\w-]+)"?:\s*\{', m.group(1))
        # blocks: [prefix, id1, body1, id2, body2, ...]
        for i in range(1, len(blocks) - 1, 2):
            mid, body = blocks[i], blocks[i + 1]
            model_ids.add(mid)
            if mid not in fish_ids:
                fail("data-model.js: SPECIES_MODEL.%s is not in data-fish.js" % mid)
            tm = re.search(r"temp:\s*\[([^\]]+)\]", body)
            tv = parse_nums(tm.group(1)) if tm else None
            if not tv or len(tv) != 4:
                fail("data-model.js: SPECIES_MODEL.%s temp must have 4 numbers" % mid)
            elif not (tv[0] < tv[1] <= tv[2] < tv[3]):
                fail("data-model.js: SPECIES_MODEL.%s temp must be [min, opt1, opt2, max] in ascending order" % mid)
            mm = re.search(r"months:\s*\[([^\]]+)\]", body)
            mv = parse_nums(mm.group(1)) if mm else None
            if not mv or len(mv) != 12:
                fail("data-model.js: SPECIES_MODEL.%s months must have 12 numbers" % mid)
            elif any(v <= 0 for v in mv):
                fail("data-model.js: SPECIES_MODEL.%s months must be positive" % mid)
            pm = re.search(r'time:\s*"([^"]+)"', body)
            if not pm:
                fail("data-model.js: SPECIES_MODEL.%s has no time profile" % mid)
            elif profiles and pm.group(1) not in profiles:
                fail("data-model.js: SPECIES_MODEL.%s uses unknown time profile %s" % (mid, pm.group(1)))
            prm = re.search(r"\bpressure:\s*([0-9.]+)", body)
            if not prm or not (0 < float(prm.group(1)) <= 2):
                fail("data-model.js: SPECIES_MODEL.%s pressure must be a number in (0, 2]" % mid)
            irm = re.search(r"\bice:\s*([0-9.]+)", body)
            if not irm or not (0 <= float(irm.group(1)) <= 2):
                fail("data-model.js: SPECIES_MODEL.%s ice must be a number in [0, 2]" % mid)
            po = re.search(r"pressureOpt:\s*\[([^\]]+)\]", body)
            pv = parse_nums(po.group(1)) if po else None
            if not pv or len(pv) != 2:
                fail("data-model.js: SPECIES_MODEL.%s pressureOpt must have 2 numbers" % mid)
            elif not (700 <= pv[0] < pv[1] <= 790):
                fail("data-model.js: SPECIES_MODEL.%s pressureOpt must be [low, high] in 700..790 mm" % mid)
            do = re.search(r"depthOpt:\s*\[([^\]]+)\]", body)
            dv = parse_nums(do.group(1)) if do else None
            if not dv or len(dv) != 2:
                fail("data-model.js: SPECIES_MODEL.%s depthOpt must have 2 numbers" % mid)
            elif not (0 < dv[0] < dv[1] <= 50):
                fail("data-model.js: SPECIES_MODEL.%s depthOpt must be [from, to] in 0..50 m" % mid)
            if not re.search(r'depth:\s*"[^"]+"', body):
                fail("data-model.js: SPECIES_MODEL.%s has no depth description" % mid)
            wd = re.search(r"weatherDamp:\s*([0-9.]+)", body)
            if wd:
                if not (0 < float(wd.group(1)) <= 1):
                    fail("data-model.js: SPECIES_MODEL.%s weatherDamp must be in (0, 1]" % mid)
            elif groups.get(mid) == "invasive":
                fail("data-model.js: invasive species %s must have weatherDamp < 1" % mid)
            if groups.get(mid) == "invasive" and wd and not (float(wd.group(1)) < 1):
                fail("data-model.js: invasive species %s weatherDamp must be < 1" % mid)
    missing = sorted(fish_ids - model_ids)
    if missing:
        fail("data-model.js: SPECIES_MODEL missing for %d species: %s" % (len(missing), ", ".join(missing)))
    return model_ids


def load_extra(fish_ids):
    path = os.path.join(ROOT, "js/data-extra.js")
    if not os.path.exists(path):
        return
    text = read("js/data-extra.js")
    REQUIRED_EXTRA = {
        "schuka", "okun", "sudak", "bersh", "zhereh", "nalim", "ugor", "som",
        "lesh", "gustera", "plotva", "krasnoperka", "golavl", "yaz", "elec",
        "karas-serebristy", "karas-zolotoy", "karp", "sazan", "lin", "belyy-amur",
        "tolstolobik", "ukleyka", "chehon", "beloglazka", "sinec", "podust",
        "harius", "sterlyad", "ershh", "peskar"
    }
    m = re.search(r"window\.FISH_EXTRA\s*=\s*\{(.*?)\n\};", text, re.S)
    if m:
        extra_block = m.group(1)
        keys = re.findall(r'(?m)^  "?([\w-]+)"?:\s*\{', extra_block)
        for k in keys:
            if k not in fish_ids:
                fail("data-extra.js: FISH_EXTRA.%s is not in data-fish.js" % k)
        for k in sorted(REQUIRED_EXTRA - set(keys)):
            fail("data-extra.js: FISH_EXTRA is missing significant species %s" % k)
        for k in sorted(REQUIRED_EXTRA):
            mm = re.search(r'(?m)^  "?' + re.escape(k) + r'"?: \{', extra_block)
            if not mm:
                continue
            end = extra_block.find("\n  }", mm.end())
            block = extra_block[mm.start():end if end >= 0 else len(extra_block)]
            for season in ("spring", "summer", "autumn", "winter"):
                if season + ":" not in block:
                    fail("data-extra.js: FISH_EXTRA.%s has no %s season" % (k, season))
    m = re.search(r"window\.FISH_SIMILAR\s*=\s*\{(.*?)\n\};", text, re.S)
    if m:
        for k, arr in re.findall(r'"?([\w-]+)"?:\s*\[([^\]]*)\]', m.group(1)):
            if k not in fish_ids:
                fail("data-extra.js: FISH_SIMILAR.%s is not in data-fish.js" % k)
            for v in re.findall(r'"([^"]+)"', arr):
                if v not in fish_ids:
                    fail("data-extra.js: FISH_SIMILAR.%s -> %s is not in data-fish.js" % (k, v))


RECIPE_CATEGORIES = {"groundbait", "bait", "additive"}
RECIPE_SEASONS = {"spring", "summer", "autumn", "winter"}
RECIPE_CONFIDENCE = {"practice", "medium", "folklore"}
RECIPE_WATER_TYPES = {"озеро", "водохранилище", "река", "малая река", "пруд", "канал", "другое"}
RECIPE_CONDITIONS = {"overcast", "rain", "hot", "calm", "wind", "afterRain", "turbid", "grass", "night"}
RECIPE_PORTIONS = {"little", "medium", "generous"}
RECIPE_MIN_COUNTS = {"groundbait": 16, "bait": 18, "additive": 17}
REQUIRED_RECIPES = {
    "gb-universal-summer", "gb-bream-dark", "gb-crucian-sweet", "gb-feeder-river-heavy",
    "gb-winter-ice", "gb-cold-sparing", "gb-dusting-ukleyka", "gb-trout",
    "gb-pellet-carp", "gb-hemp-bream-river", "gb-winter-roach-dust", "gb-light-veg-heat", "gb-som-night",
    "bait-mastyrka", "bait-pearl-barley", "bait-corn", "bait-dough-garlic",
    "bait-earthworm-prep", "bait-pellet-hair", "bait-homemade-boilies", "bait-boiled-potato",
    "bait-shrimp", "bait-maybug-grasshopper", "bait-corn-honey-garlic",
    "add-vanilla", "add-coriander", "add-ground-clay",
    "add-hemp", "add-dill", "add-cinnamon", "add-berry", "add-betain", "add-veg-oil"
}


def load_recipes(fish_ids):
    path = os.path.join(ROOT, "js/data-recipes.js")
    if not os.path.exists(path):
        fail("data-recipes.js: file not found")
        return set()
    text = read("js/data-recipes.js")
    m = re.search(r"window\.RECIPES\s*=\s*(\[.*\]);", text, re.S)
    if not m:
        fail("data-recipes.js: window.RECIPES not found")
        return set()
    try:
        data = json.loads(m.group(1))
    except Exception as e:
        fail("data-recipes.js: cannot parse JSON: %s" % e)
        return set()
    if not isinstance(data, list):
        fail("data-recipes.js: RECIPES is not a list")
        return set()
    ids = set()
    counts = {}
    for r in data:
        rid = r.get("id")
        if not rid:
            fail("data-recipes.js: recipe without id: %r" % (r.get("title"),))
            continue
        if not re.match(r"^[a-z0-9-]+$", rid):
            fail("data-recipes.js: invalid recipe id %r" % rid)
        if rid in ids:
            fail("data-recipes.js: duplicate recipe id %s" % rid)
        ids.add(rid)
        for key in ("title", "summary"):
            if not isinstance(r.get(key), str) or not r.get(key).strip():
                fail("data-recipes.js: %s has no %s" % (rid, key))
        cat = r.get("category")
        if cat not in RECIPE_CATEGORIES:
            fail("data-recipes.js: %s has unknown category %r" % (rid, cat))
        else:
            counts[cat] = counts.get(cat, 0) + 1
        if r.get("confidence") not in RECIPE_CONFIDENCE:
            fail("data-recipes.js: %s has unknown confidence %r" % (rid, r.get("confidence")))
        if not isinstance(r.get("priority"), (int, float)) or isinstance(r.get("priority"), bool):
            fail("data-recipes.js: %s priority must be a number" % rid)
        species = r.get("species")
        if not isinstance(species, list) or not species:
            fail("data-recipes.js: %s species must be a non-empty list" % rid)
        else:
            for sid in species:
                if sid not in fish_ids:
                    fail("data-recipes.js: %s references unknown species %s" % (rid, sid))
        seasons = r.get("seasons")
        if not isinstance(seasons, list) or not seasons:
            fail("data-recipes.js: %s seasons must be a non-empty list" % rid)
        else:
            for s in seasons:
                if s not in RECIPE_SEASONS:
                    fail("data-recipes.js: %s has unknown season %r" % (rid, s))
            if len(set(seasons)) != len(seasons):
                fail("data-recipes.js: %s has duplicate seasons" % rid)
        water_types = r.get("waterTypes")
        if not isinstance(water_types, list) or not water_types:
            fail("data-recipes.js: %s waterTypes must be a non-empty list" % rid)
        else:
            for wt in water_types:
                if wt not in RECIPE_WATER_TYPES:
                    fail("data-recipes.js: %s has unknown water type %r" % (rid, wt))
        flowing = r.get("flowing")
        if flowing is not None and not isinstance(flowing, bool):
            fail("data-recipes.js: %s flowing must be true, false or null" % rid)
        temp_range = r.get("tempRange")
        if (
            not isinstance(temp_range, list)
            or len(temp_range) != 2
            or not all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in temp_range)
            or not (0 <= temp_range[0] < temp_range[1] <= 30)
        ):
            fail("data-recipes.js: %s tempRange must be [min, max] within 0..30 °C" % rid)
        conditions = r.get("conditions")
        if not isinstance(conditions, list) or not conditions:
            fail("data-recipes.js: %s conditions must be a non-empty list" % rid)
        else:
            for c in conditions:
                if c not in RECIPE_CONDITIONS:
                    fail("data-recipes.js: %s has unknown condition %r" % (rid, c))
            if len(set(conditions)) != len(conditions):
                fail("data-recipes.js: %s has duplicate conditions" % rid)
        if r.get("portion") not in RECIPE_PORTIONS:
            fail("data-recipes.js: %s has unknown portion %r" % (rid, r.get("portion")))
        if not isinstance(r.get("ice"), bool):
            fail("data-recipes.js: %s ice must be boolean" % rid)
        ingredients = r.get("ingredients")
        if not isinstance(ingredients, list) or not ingredients:
            fail("data-recipes.js: %s ingredients must be a non-empty list" % rid)
        else:
            for ing in ingredients:
                if not isinstance(ing, dict) or not str(ing.get("name", "")).strip() or not str(ing.get("amount", "")).strip():
                    fail("data-recipes.js: %s has incomplete ingredient %r" % (rid, ing))
        for key in ("steps", "tips"):
            vals = r.get(key)
            if not isinstance(vals, list):
                fail("data-recipes.js: %s %s must be a list" % (rid, key))
                continue
            if key == "steps" and not vals:
                fail("data-recipes.js: %s steps must not be empty" % rid)
            for v in vals:
                if not isinstance(v, str) or not v.strip():
                    fail("data-recipes.js: %s has empty %s item" % (rid, key))
        if not r.get("tips"):
            fail("data-recipes.js: %s must have at least one tip" % rid)
    for cat, need in RECIPE_MIN_COUNTS.items():
        if counts.get(cat, 0) < need:
            fail("data-recipes.js: expected at least %d %s recipes, got %d" % (need, cat, counts.get(cat, 0)))
    for rid in sorted(REQUIRED_RECIPES - ids):
        fail("data-recipes.js: missing required recipe %s" % rid)
    return ids


ADVICE_CONDITIONS = {
    "groups", "species", "waterLt", "waterGt", "airLt", "airGt", "months", "seasons",
    "pressureTrendLt", "pressureTrendGt", "pressureLt", "pressureGt", "windLt", "windGt", "windDirIn", "cloudLt", "cloudGt",
    "precip", "precipGt", "precipLt", "moonIllumGt", "moonIllumLt", "moonWaxing", "hours", "dayPart",
    "waterTypes", "ice", "depthLt", "depthGt", "clarity", "flowing", "tempDeltaGt", "tempDeltaLt",
    "gustGt", "pressureDayLt", "pressureDayGt", "pressureAccelLt", "pressureAccelGt",
    "pressureNext3Lt", "pressureNext3Gt", "visibilityLt", "stormProbGt", "snowCmGt", "windBank",
    "rain24Gt", "rain48Gt", "level", "regulated", "windChange", "monthDay"
}
ADVICE_TOPICS = {"groundbait", "bait", "tackle", "tactics", "weather", "moon", "water", "ice", "season"}
ADVICE_CONFIDENCE = {"practice", "medium", "folklore"}
REQUIRED_ADVICE = {
    "scene-overcast-drizzle", "scene-pressure-plunge", "scene-heat-calm",
    "scene-first-ice", "scene-wind-into-shore"
}
ADVICE_LEVELS = {"низкий", "обычный", "высокий", "прибывает", "падает"}
ADVICE_WIND_BANK = {"in", "out", "along"}


def load_advice(fish_ids, recipe_ids=None):
    path = os.path.join(ROOT, "js/data-advice.js")
    if not os.path.exists(path):
        return
    text = read("js/data-advice.js")
    try:
        data = json.loads(between(text, "["))
    except Exception as e:
        fail("data-advice.js: cannot parse JSON: %s" % e)
        return
    ids = set()
    recipe_tips = 0
    for tip in data:
        tid = tip.get("id")
        if not tid:
            fail("data-advice.js: tip without id")
            continue
        if tid in ids:
            fail("data-advice.js: duplicate tip id %s" % tid)
        ids.add(tid)
        if tip.get("topic") not in ADVICE_TOPICS:
            fail("data-advice.js: %s has unknown topic %r" % (tid, tip.get("topic")))
        if tip.get("confidence") not in ADVICE_CONFIDENCE:
            fail("data-advice.js: %s has unknown confidence %r" % (tid, tip.get("confidence")))
        if not tip.get("text"):
            fail("data-advice.js: %s has no text" % tid)
        if tip.get("recipe"):
            recipe_tips += 1
            if recipe_ids is not None and tip.get("recipe") not in recipe_ids:
                fail("data-advice.js: %s references unknown recipe %s" % (tid, tip.get("recipe")))
        when = tip.get("when") or {}
        if not isinstance(when, dict) or not when:
            fail("data-advice.js: %s has empty when" % tid)
            continue
        for key, val in when.items():
            if key not in ADVICE_CONDITIONS:
                fail("data-advice.js: %s uses unknown condition %r" % (tid, key))
            for fk in ("species", "groups", "waterTypes", "months", "seasons", "dayPart", "windDirIn", "hours"):
                if key == fk and not isinstance(val, list):
                    fail("data-advice.js: %s condition %s must be a list" % (tid, key))
            if key == "species":
                for v in val:
                    if v not in fish_ids:
                        fail("data-advice.js: %s references unknown species %s" % (tid, v))
            if key == "windBank":
                vals = val if isinstance(val, list) else [val]
                for v in vals:
                    if v not in ADVICE_WIND_BANK:
                        fail("data-advice.js: %s has invalid windBank %r" % (tid, v))
            if key == "level":
                vals = val if isinstance(val, list) else [val]
                for v in vals:
                    if v not in ADVICE_LEVELS:
                        fail("data-advice.js: %s has invalid level %r" % (tid, v))
            if key == "regulated" and not isinstance(val, bool):
                fail("data-advice.js: %s condition regulated must be boolean" % tid)
    for rid in sorted(REQUIRED_ADVICE - ids):
        fail("data-advice.js: missing scenario advice %s" % rid)
    if recipe_ids and recipe_tips < 8:
        fail("data-advice.js: expected at least 8 tips linked to recipes, got %d" % recipe_tips)


def check_forbidden():
    bad = [
        r"запрещ", r"промысл", r"рыболовн\w*\s+правил", r"\bправил[ао]?\s+рыболовств",
        r"\bнельзя\b", r"добывается", r"ограничен", r"\bмера\w*\s+охран",
    ]
    files = ["index.html", "README.md"]
    js_dir = os.path.join(ROOT, "js")
    for name in sorted(os.listdir(js_dir)):
        if name.endswith(".js"):
            files.append("js/" + name)
    for rel in files:
        text = read(rel)
        for pat in bad:
            for m in re.finditer(pat, text, re.I):
                frag = text[max(0, m.start() - 25):m.end() + 25].replace("\n", " ")
                fail("forbidden wording in %s: ...%s..." % (rel, frag))


def check_features():
    store = read("js/store.js")
    m = re.search(r"const PROFILE_KEYS = \[([^\]]+)\]", store)
    if not m:
        fail("store.js: PROFILE_KEYS not found")
    else:
        for key in ("bank", "levelDate", "regulated", "points"):
            if '"%s"' % key not in m.group(1):
                fail("store.js: PROFILE_KEYS must include %s" % key)
    weather = read("js/weather.js")
    m = re.search(r"const CACHE_V = (\d+)", weather)
    if not m or int(m.group(1)) < 6:
        fail("weather.js: CACHE_V must be at least 6 (spreadTemp/spreadWind, v1.19)")
    m = re.search(r"const MODELS = \[([^\]]+)\]", weather)
    if not m or len(re.findall(r'"[^"]+"', m.group(1))) < 2:
        fail("weather.js: MODELS must list several models for the ensemble")
    for needle in ("visibility", "thunderstorm_probability", "snow_depth", "stormProb", "snowMax", "stormMax"):
        if needle not in weather:
            fail("weather.js: %s not found" % needle)
    forecast = read("js/forecast.js")
    for fn in ("rainPastFactor", "frontFactor", "bankFactor", "confidenceFor", "weatherDamped",
               "visibilityFactor", "stormFactor", "snowFactor", "clarityAfterRain", "levelInfo",
               "isRegulated", "compareDays", "comparePhrase", "monthTop"):
        if fn + "(" not in forecast:
            fail("forecast.js: %s not found" % fn)
    for needle in ("depthOpt", "weatherDamp"):
        if needle not in forecast:
            fail("forecast.js: species profile field %s not used for scoring" % needle)
    # v1.18.0: исправления логики прогноза.
    for needle in ("iceFactor(ctx.water, m.ice, ctx.ice)", "month <= 2 || month >= 9", "rawScore",
                   "modelCount", "horizonDays", "adjust(dayScore, water.id, fishId)", "COMPARE_SKIP", "speciesAt("):
        if needle not in forecast:
            fail("forecast.js: %s not found (v1.18 forecast fixes)" % needle)
    if "avg(all)" in forecast:
        fail("forecast.js: aggregate hour score must not depend on the whole species list (avg(all))")
    water = read("js/water.js")
    for needle in ("obsStale", "!info.flowing", "airAnom"):
        if needle not in water:
            fail("water.js: %s not found (v1.18 water fixes)" % needle)
    for needle in ("AbortController", "FETCH_TIMEOUT", "dailyIndex"):
        if needle not in weather:
            fail("weather.js: %s not found (v1.18 fetch timeout / daily by date)" % needle)
    # v1.19.0: гидрология и метеорология — история замеров воды, автотренд
    # уровня по сохранённым наблюдениям, разброс температуры и ветра в
    # ансамбле, справочная оценка волны и вероятность осадков в показе.
    for needle in ("getObsList", "usedObs", "observedAll", "staleObs"):
        if needle not in water:
            fail("water.js: %s not found (v1.19 multi-observation water temperature)" % needle)
    for needle in ("levelObs", "getWaterObsHistory", "removeWaterObs", "recordLevelObs",
                   "getLevelObsMap", "OBS_LIMIT", "normalizeObsEntry", "normalizeLevelList"):
        if needle not in store:
            fail("store.js: %s not found (v1.19 observation history)" % needle)
    for needle in ("spreadTemp", "spreadWind", "waveEstimate", "precipProb"):
        if needle not in weather:
            fail("weather.js: %s not found (v1.19 ensemble spreads / wave)" % needle)
    for needle in ("effectiveLevel", "normalizeLevelHistory", "levelFromHistory", "levelHistoryCount",
                   "levelHistory", "spreadTemp", "spreadWind"):
        if needle not in forecast:
            fail("forecast.js: %s not found (v1.19 level trend / confidence spreads)" % needle)
    if "levelHistory" not in read("js/advice.js"):
        fail("advice.js: levelHistory not passed to levelInfo (v1.19 level trend in advice)")
    if "levelHistory" not in read("js/ui.js"):
        fail("ui.js: levelHistory not attached to waters (v1.19 level trend)")
    sfc_src = read("js/screen-forecast.js")
    for needle in ("observedAll", "obs-list", "obs-item", "obs-remove", "wind-wave",
                   "Волна на открытой воде", "вероятность осадков в этот час"):
        if needle not in sfc_src:
            fail("screen-forecast.js: %s not found (v1.19 UI)" % needle)
    if "klev.levelobs.v1" not in read("js/screen-more.js"):
        fail("screen-more.js: klev.levelobs.v1 not cleared on reset (v1.19)")
    sw = read("sw.js")
    m = re.search(r'const VERSION = "klev-by-v(\d+)\.(\d+)\.(\d+)"', sw)
    if not m:
        fail("sw.js: VERSION not found")
    elif (int(m.group(1)), int(m.group(2)), int(m.group(3))) < (1, 19, 0):
        fail("sw.js: VERSION must be at least v1.19.0 (hydrology / meteorology deeper)")
    for ref in ("./js/data-recipes.js", "./js/recipe-match.js", "./js/screen-recipes.js", "./js/screen-where.js",
                "./js/calibration.js", "./js/travel.js", "./js/screen-accuracy.js", "./js/screen-plan.js"):
        if ref not in sw:
            fail("sw.js: SHELL must include %s" % ref)
    html = read("index.html")
    for ref in ("./js/data-recipes.js", "./js/recipe-match.js", "./js/screen-forecast.js", "./js/screen-where.js",
                "./js/calibration.js", "./js/travel.js", "./js/screen-accuracy.js", "./js/screen-plan.js"):
        if ref not in html:
            fail("index.html: script %s not found" % ref)
    ppos = [html.find(ref) for ref in ('src="./js/store.js"', 'src="./js/recipe-match.js"', 'src="./js/travel.js"',
                                       'src="./js/screen-plan.js"', 'src="./js/app.js"')]
    if all(p >= 0 for p in ppos) and not (ppos[0] < ppos[3] and ppos[1] < ppos[3] and ppos[2] < ppos[3] < ppos[4]):
        fail("index.html: screen-plan.js must load after store/recipe-match/travel and before app.js")
    tpos = [html.find(ref) for ref in ('src="./js/store.js"', 'src="./js/travel.js"', 'src="./js/screen-where.js"', 'src="./js/app.js"')]
    if all(p >= 0 for p in tpos) and not (tpos[0] < tpos[1] < tpos[2] < tpos[3]):
        fail("index.html: travel.js must load after store.js and before screen-where.js/app.js")
    cpos = [html.find(ref) for ref in ('src="./js/forecast.js"', 'src="./js/ui.js"', 'src="./js/calibration.js"', 'src="./js/screen-forecast.js"')]
    if all(p >= 0 for p in cpos) and not (cpos[0] < cpos[2] and cpos[1] < cpos[2] < cpos[3]):
        fail("index.html: calibration.js must load after forecast.js/ui.js and before screen-forecast.js")
    pos = [html.find(ref) for ref in ('src="./js/data-recipes.js"', 'src="./js/recipe-match.js"', 'src="./js/screen-forecast.js"')]
    if all(p >= 0 for p in pos) and not (pos[0] < pos[1] < pos[2]):
        fail("index.html: recipe-match.js must load after data-recipes.js and before screen-forecast.js")
    wpos = [html.find(ref) for ref in ('src="./js/forecast.js"', 'src="./js/ui.js"', 'src="./js/screen-where.js"', 'src="./js/app.js"')]
    if all(p >= 0 for p in wpos) and not (wpos[0] < wpos[2] and wpos[1] < wpos[2] < wpos[3]):
        fail("index.html: screen-where.js must load after forecast.js/ui.js and before app.js")
    appsrc = read("js/app.js")
    for needle in ('K.store.ensureCustomFavorites()', 'a === "where"', 'screen: "where"', 'a === "accuracy"', 'screen: "accuracy"',
                   'a === "plan"', 'screen: "plan"', 'b === "new"', 'mode: "new", query: query', 'mode: "view"'):
        if needle not in appsrc:
            fail("app.js: %s not found" % needle)
    fc_early = read("js/screen-forecast.js")
    if "K.calibration.adjust" not in forecast:
        fail("forecast.js: K.calibration.adjust not found (personal calibration is not applied)")
    if "Личная поправка" not in fc_early:
        fail("forecast.js: Личная поправка not found (personal calibration is not shown)")
    cal = read("js/calibration.js")
    for needle in ("K.calibration", "SIGN", "MIN_N = 3", "MAX_BIAS = 12", "function signals", "function biasFor",
                   "function forWater", "function adjust", "function summary", "K.store.getFeedback", "K.store.getTrips"):
        if needle not in cal:
            fail("calibration.js: %s not found" % needle)
    for needle in ("function forScope", "function forSpecies", "aggN", "daysWithFeedback", "normFish", "Без даты"):
        if needle not in cal:
            fail("calibration.js: %s not found (v1.18 calibration scope / dedupe)" % needle)
    acc = read("js/screen-accuracy.js")
    for needle in ("K.screens.accuracy", "Точность прогноза", "K.calibration.summary", "calToggle", "accuracy-stats",
                   "accuracy-row", "accuracy-bias", "accuracy-recent", "verdict-pill", "Куда поехать",
                   "Личная поправка", "Совпало"):
        if needle not in acc:
            fail("screen-accuracy.js: %s not found" % needle)
    for needle in ("#/accuracy", "Точность прогноза"):
        if needle not in fc_early:
            fail("screen-forecast.js: %s not found" % needle)
    for needle in ("klev.migr.v1", "ensureCustomFavorites", "addFavorite(prepared.id)", "addFavorite(w.id)", "getCustomWaters().forEach",
                   "klev.plans.v1", "function cleanPlan", "function getPlans", "function getPlan", "function addPlan",
                   "function updatePlan", "function deletePlan", "plans: getPlans()", "payload.plans", "result.plans",
                   "weatherMem", "oldestWeatherKeys", "write(KEYS.weather, all, true)"):
        if needle not in store:
            fail("store.js: %s not found" % needle)
    where_src = read("js/screen-where.js")
    for needle in ("K.screens.where", "Куда поехать", "Мои водоёмы", "Избранные", "K.weather.load",
                   "F.weekReport", "F.scoreLabel", "F.formatWindow", "buildEntry", "sortEntries", "cardHtml",
                   "where-card", "where-rank", "where-best", "where-score", "where-facts", "where-links",
                   "whereRefresh", "whereScope", "whereSearch", "whereDays", "Лучший выбор", "Ближайшие 7 дней",
                   "Среди своих водоёмов ничего не найдено", "Среди избранных водоёмов ничего не найдено",
                   "K.travel.home", "K.travel.forWater", "K.travel.departure", "whereSort", "whereTravel",
                   "homeGeo", "homeMinsk", "homeClear", "travel-setup", "travel-bar", "Выехать",
                   "по времени в пути", "по балансу балла и дороги", "Дорога — оценка по прямой"):
        if needle not in where_src:
            fail("screen-where.js: %s not found" % needle)
    travel = read("js/travel.js")
    for needle in ("K.travel", "MINSK", "function home", "function setHome", "function distanceKm",
                   "function minutesFor", "function formatKm", "function formatMinutes", "function departure",
                   "function forWater", "накануне в"):
        if needle not in travel:
            fail("travel.js: %s not found" % needle)
    if not re.search(r"window\.RECIPES\s*=\s*\[", read("js/data-recipes.js")):
        fail("data-recipes.js: window.RECIPES array not found")
    recipes = read("js/screen-recipes.js")
    for needle in ("recipeSearch", "recipe-intro", "ing-list", "recipe-steps", "recipe-tips",
                   "K.recipes", "forSpecies", "mountList", "mountCard", "keep=1"):
        if needle not in recipes:
            fail("screen-recipes.js: %s not found" % needle)
    more = read("js/screen-more.js")
    for needle in ("#/recipes", "Рецепты и добавки", "#/where", "Куда поехать", "klev.migr.v1", "#/accuracy", "Точность прогноза",
                   "#/plan", "Планировщик выезда", "klev.plans.v1"):
        if needle not in more:
            fail("screen-more.js: %s not found" % needle)
    plan = read("js/screen-plan.js")
    for needle in ("K.screens.plan", "Планировщик выезда", "K.store.getPlans", "K.store.getPlan", "K.store.addPlan",
                   "K.store.updatePlan", "K.store.deletePlan", "K.recipeMatch.pick", "K.water.series",
                   "F.weekReport", "function generateItems", "function suggestedDeparture", "function buildIcs",
                   "BEGIN:VCALENDAR", "BEGIN:VALARM", "TRIGGER:-PT2H", "function foldIcs", "function icsEsc",
                   "airMin", "airMax", "precipSum", "windMax", "fallbackBait", "fallbackGroundbait",
                   "plan-card", "plan-progress", "plan-item", "plan-check", "plan-add",
                   "planIcs", "planDelete", "planRebuild", "planDeparture", "planAddText", "planNote",
                   "Собрать список", "Собираем", "В календарь", "Записать результат", "#/diary?tab=trips",
                   "Обновить по прогнозу", "Новый план", "Все планы", "Результат можно записать в день выезда",
                   "plan-result-hint", "sortedForList"):
        if needle not in plan:
            fail("screen-plan.js: %s not found" % needle)
    diary = read("js/screen-diary.js")
    for needle in ("prefillFromQuery", "state.prefill", "tripFormHtml(editing || state.prefill)",
                   'q.tab === "trips"'):
        if needle not in diary:
            fail("screen-diary.js: %s not found (planner prefill)" % needle)
    ui = read("js/ui.js")
    if "recipes:" not in ui or "route:" not in ui or "plan:" not in ui or "function download(filename, text, mime)" not in ui:
        fail("ui.js: recipes/route/plan icon or download mime not found")
    advice = read("js/advice.js")
    if "recipe: t.recipe" not in advice:
        fail("advice.js: recipe field is not passed to tips")
    if "month <= 2 || month >= 9" not in advice:
        fail("advice.js: cold season must be months <= 2 or >= 9 (v1.18 fix)")
    waters = read("js/screen-waters.js")
    for bank in ('"С"', '"СВ"', '"В"', '"ЮВ"', '"Ю"', '"ЮЗ"', '"З"', '"СЗ"'):
        if bank not in waters:
            fail("screen-waters.js: bank direction %s missing" % bank)
            break
    for needle in ("levelDate", "regulated", "parsePoints", "validatePoints", "bindPointsEditor", "point-row",
                   "scopeChips", "data-scope", "Избранные", "Среди избранных водоёмов", "Среди ваших водоёмов",
                   "уже в избранном"):
        if needle not in waters:
            fail("screen-waters.js: %s not found" % needle)
    fc = read("js/screen-forecast.js")
    for needle in ("conf-badge", "bankRelation", "compareBlock", "compare-note", "monthCalendarBlock",
                   "hydrologyDetails", "pointsBlock", "visibilityText", "hero-moon", "hero-cal",
                   "advice-recipes-btn", "advice-recipe-link",
                   "matchBlock", "match-card", "match-pct", "match-regime", "match-addon",
                   "recipeMatchCard", "K.recipeMatch.pick", "where-entry", "#/where",
                   "#/plan/new", "Планировщик выезда"):
        if needle not in fc:
            fail("screen-forecast.js: %s not found" % needle)
    for needle in ("rawScore", "obsStale", "forScope", "дата замера не указана"):
        if needle not in fc:
            fail("screen-forecast.js: %s not found (v1.18 UI fixes)" % needle)
    css = read("css/app.css")
    for needle in (".match-card", ".match-pct", ".match-regime", ".match-addon", ".match-predator", ".match-fallback",
                   ".match-portion", ".match-more", ".where-entry", ".where-card", ".where-rank", ".where-best",
                   ".where-score", ".where-facts", ".where-links", ".where-tip", ".link-more",
                   ".section-head .block-title", ".hero-cal", ".cal-card", ".accuracy-stats", ".accuracy-row",
                   ".accuracy-bias", ".accuracy-recent", ".verdict-pill", ".travel-setup", ".travel-bar",
                   ".travel-actions", ".link-btn", ".where-controls", ".plan-card", ".plan-fc-head",
                   ".plan-progress", ".plan-item", ".plan-check", ".plan-add", ".plan-result-hint",
                   ".obs-list", ".obs-item", ".wind-wave"):
        if needle not in css:
            fail("css/app.css: %s not found" % needle)
    species = read("js/screen-species.js")
    for needle in ("monthCalendarHtml", "month-cal", "recipesBlock", "recipe-more-link"):
        if needle not in species:
            fail("screen-species.js: %s not found" % needle)


def check_match_scenarios(fish_ids):
    """Сценарии подбора: под типовые условия есть прикормка, наживка и добавка, а модуль умеет хищников и запасной вариант."""
    text = read("js/data-recipes.js")
    m = re.search(r"window\.RECIPES\s*=\s*(\[.*\]);", text, re.S)
    if not m:
        return
    try:
        recipes = json.loads(m.group(1))
    except Exception:
        return

    def find(cat, fish, season, temp, water_type=None, ice=False, flowing=None):
        for r in recipes:
            if r.get("category") != cat or fish not in (r.get("species") or []):
                continue
            if season not in (r.get("seasons") or []):
                continue
            tr = r.get("tempRange") or [0, 0]
            if not (tr[0] <= temp <= tr[1]):
                continue
            if ice and not r.get("ice"):
                continue
            if water_type and water_type not in (r.get("waterTypes") or []):
                continue
            if flowing is not None and r.get("flowing") not in (flowing, None):
                continue
            return r.get("id")
        return None

    scenarios = [
        ("лето, стоячая вода, лещ", "lesh", "summer", 21, "водохранилище", False, False),
        ("зима, лёд, плотва", "plotva", "winter", 1, "озеро", True, False),
        ("весна, форель на течении", "forel", "spring", 9, "река", False, True),
        ("осень, карп в пруду", "karp", "autumn", 15, "пруд", False, False),
        ("лето, карась в озере", "karas-zolotoy", "summer", 23, "озеро", False, False),
        ("лето, течение, язь", "yaz", "summer", 19, "река", False, True),
        ("лето, течение, подуст", "podust", "summer", 19, "река", False, True),
        ("осень, течение, судак", "sudak", "autumn", 12, "река", False, True),
    ]
    for label, fish, season, temp, wtype, ice, flowing in scenarios:
        if fish not in fish_ids:
            fail("match scenarios: unknown fish %s" % fish)
            continue
        if not find("groundbait", fish, season, temp, wtype, ice, flowing):
            fail("match scenarios: no groundbait for %s" % label)
        if not find("bait", fish, season, temp, wtype, ice, flowing):
            fail("match scenarios: no bait for %s" % label)
    for fish, season, temp in (("karas-zolotoy", "summer", 23), ("lesh", "summer", 21), ("karp", "autumn", 15)):
        if not find("additive", fish, season, temp, "озеро", False, None):
            fail("match scenarios: no additive for %s (%s)" % (fish, season))
    for pred in ("schuka", "sudak", "zhereh"):
        if not find("bait", pred, "summer", 18, "озеро", False, None):
            fail("match scenarios: no bait for predator %s" % pred)
    module = read("js/recipe-match.js")
    for needle in ("K.recipeMatch", "scoreRecipe", "envFor", "regimeFor", "additivesFor",
                   "fallbackGroundbait", "fallbackBait", "PREDATORS", '"schuka"', '"sudak"', '"zhereh"',
                   "tempRange", "conditions", "portion", "SUITABLE_MIN", "рецепт нацелен на вид", "30–40 минут", "20–30 минут", "15–25 минут",
                   "Целенаправленная прикормка не нужна"):
        if needle not in module:
            fail("recipe-match.js: %s not found" % needle)


def check_shell(fish, waters):
    html = read("index.html")
    for ref in re.findall(r'(?:src|href)="\./([^"]+)"', html):
        if not os.path.exists(os.path.join(ROOT, ref)):
            fail("index.html references missing file: %s" % ref)
    sw = read("sw.js")
    m = re.search(r"const SHELL = \[(.*?)\];", sw, re.S)
    if not m:
        fail("sw.js: SHELL not found")
    else:
        for ref in re.findall(r'"\./([^"]*)"', m.group(1)):
            if ref and not os.path.exists(os.path.join(ROOT, ref)):
                fail("sw.js SHELL references missing file: %s" % ref)
    manifest = json.loads(read("manifest.webmanifest"))
    for icon in manifest.get("icons", []):
        src = icon.get("src", "").lstrip("./")
        if src and not os.path.exists(os.path.join(ROOT, src)):
            fail("manifest.webmanifest references missing icon: %s" % src)
    scripts = set(re.findall(r'src="\./(js/[^"]+)"', html))
    for js_file in sorted(os.listdir(os.path.join(ROOT, "js"))):
        if js_file.endswith(".js") and ("js/" + js_file) not in scripts:
            fail("js/%s is not included in index.html" % js_file)


def main():
    fish = load_fish()
    fish_ids = set(f["id"] for f in fish)
    waters = load_waters()
    for w in waters:
        for fid in w.get("fish", []):
            if fid not in fish_ids:
                fail("data-waters.js: %s references unknown fish %s" % (w.get("id"), fid))
    groups = {f["id"]: f.get("group") for f in fish}
    load_model(fish_ids, groups)
    load_extra(fish_ids)
    recipe_ids = load_recipes(fish_ids)
    load_advice(fish_ids, recipe_ids)
    check_forbidden()
    check_features()
    check_match_scenarios(fish_ids)
    check_shell(fish, waters)
    # Типовые инварианты
    print("fish: %d, waters: %d, recipes: %d" % (len(fish), len(waters), len(recipe_ids)))
    if errors:
        print("FAILED (%d):" % len(errors))
        for e in errors:
            print(" - " + e)
        return 1
    print("OK: all checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
