"""Read the exported artifacts independently of the JS study. No dependencies."""
from collections import Counter, defaultdict
import csv
import json
import math
from pathlib import Path
from statistics import mean, median
from struct import iter_unpack, unpack_from
import xml.etree.ElementTree as ET

BASE = Path(__file__).resolve().parents[1]
DATA = BASE / "data"
G = 9.80665


def rows(name):
    with (DATA / (name + ".csv")).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def close(a, b, tol=.000001):
    if not math.isclose(float(a), float(b), abs_tol=tol, rel_tol=0):
        raise ValueError(f"{a} != {b}")


def check_set(name, count):
    inputs = {(r["bin"], r["id"]): r for r in rows(name + "-inputs")}
    summary = json.loads((DATA / (name + ".json")).read_text())
    assert len(inputs) == count*2
    series = defaultdict(dict)
    for r in rows(name):
        b, i, arm = r["bin"], r["id"], r["arm"]
        s = inputs[b, i]
        assert i not in series[b, arm]
        series[b, arm][i] = r
        H, R, W = map(float, (r["peak"], r["reaction"], r["threshold"]))
        close(W, G*float(s["shell"]))
        close(H-G*float(s["load"]), r["excess"])
        close(H/float(r["grip"]), r["line"])
        close(float(r["pressurePeak"])*float(r["area"]), r["airPeak"], 2e-6)
        moved = bool(int(r["moved"]))
        assert (R >= W) == moved == bool(r["cross"]) == bool(r["crossTime"])
        assert H >= float(r["excess"]) and H >= R and float(r["work"]) > 0
        assert 0 <= float(r["at"]) <= (90 if b == "round" else 140)
        assert float(r["airPeak"]) <= R + 1e-7
    assert len(series) == 10
    for (bin_name, arm), items in series.items():
        s = summary[bin_name][arm]
        assert len(items) == s["n"] == count
        ref = series[bin_name, "direct"]
        for key in ("peak", "line", "moved", "pressurePeak", "excess", "work", "reaction"):
            vals = [float(r[key]) for r in items.values()]
            changes = [float(v[key])-float(ref[i][key]) for i, v in items.items()]
            close(mean(vals), s[key]["mean"])
            close(median(vals), s[key]["median"])
            close(mean(changes), s[key]["meanChange"])
        assert sum(int(r["moved"]) for r in items.values()) == s["crossings"]
        ok = [i for i in items if items[i]["moved"] == ref[i]["moved"] == "0"]
        assert len(ok) == s["neitherCrossed"]
        if ok:
            close(mean(float(items[i]["peak"])-float(ref[i]["peak"]) for i in ok), s["meanPeakChangeNeither"])
        else:
            assert s["meanPeakChangeNeither"] is None
        if arm == "blocked":
            for i, r in items.items():
                assert float(r["peak"])+1e-8 >= float(series[bin_name, "duct"][i]["peak"])
    print(name, sum(map(len, series.values())), "rows and summary identities verified")


def check_screen():
    screen = rows("candidates")
    groups = defaultdict(list)
    for r in screen:
        if int(r["ok"]):
            groups[r["bin"], r["kind"]].append(r)
        else:
            assert not r["loss"] and not int(r["pick"])
    assert len(screen) == 194 and len(groups) == 4
    for key, good in groups.items():
        winner = min(good, key=lambda r: (float(r["loss"]), float(r["seconds"]), int(r["box"]), r["code"]))
        assert [r for r in good if int(r["pick"])] == [winner]
        counts = [int(r["wins"]) for r in rows("stability") if (r["bin"], r["kind"]) == key]
        assert sum(counts) == 500
    print("Screen eligibility, frozen winners and resample totals verified")


def cross(u, v):
    return tuple(u[k-2]*v[k-1]-v[k-2]*u[k-1] for k in range(3))


def dot(u, v):
    return sum(x*y for x, y in zip(u, v))


def mesh(source):
    blob = source.read_bytes()
    count = unpack_from("<I", blob, 80)[0]
    assert len(blob) == 84 + 50*count
    faces, edges, vertices, signed = [], Counter(), set(), []
    for row in iter_unpack("<12fH", blob[84:]):
        normal, a, b, c = row[:3], row[3:6], row[6:9], row[9:12]
        faces.append((a, b, c))
        vertices.update((a, b, c))
        edges.update([(a, b), (b, c), (c, a)])
        signed.append(dot(a, cross(b, c))/6)
        assert dot(normal, cross(tuple(x-y for x, y in zip(b, a)), tuple(x-y for x, y in zip(c, a)))) > 0
        close(dot(normal, normal), 1.)
    assert all(n == 1 and edges[b, a] == 1 for (a, b), n in edges.items())
    volume = math.fsum(signed)
    assert volume > 0
    dims = tuple(max(v)-min(v) for v in zip(*vertices))
    euler = len(vertices)-len(edges)//2+len(faces)
    return volume, dims, euler


def checks():
    if not __debug__:
        raise SystemExit("Run without -O so assertions remain enabled.")
    check_screen()
    check_set("holdout", 512)
    check_set("stress", 192)
    for b, n, height in [("round", 1, 248), ("kitchen", 2, 448)]:
        (v, d, e), (sv, sd, se) = [mesh(BASE / "models" / f"{b}-{k}.stl") for k in ("open", "sealed")]
        assert d == sd == (34., 12. if n == 1 else 235., float(height))
        assert e == 0 and se == n*2
        close(sv-v, 30*8*2*n, 1e-4)
        print(b, "watertight meshes, plug increment", round(sv-v, 4), "mm³")
    figures = list((BASE / "figures").glob("*.svg"))
    assert len(figures) == 8
    for f in figures:
        root = ET.parse(f).getroot()
        assert root.find("{*}title").text and root.find("{*}desc").text
        assert root.find(".//{*}image") is None and root.find(".//{*}script") is None
    print("Eight self-contained, named figures verified")


if __name__ == "__main__":
    checks()
