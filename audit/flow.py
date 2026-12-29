"""Numerical cross-check and sensitivity variants. Requires Python 3.9+ and C++17."""
import argparse
import csv
import io
import json
import os
import statistics
import subprocess
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
data = root / "data"
picks = json.loads((data / "selected.json").read_text())
names = ["rigid", "flex", "exponent", "timed"]
arms = ["direct", "action", "duct", "both", "blocked"]
keys = "fraction startup fade wrinkle life regather open extra darcy minor shell load leak conduct pocket drag grip gap".split()


def inputs():
    for row in csv.DictReader((data / "holdout-inputs.csv").read_text().splitlines()):
        c = picks[row["bin"]]
        for arm in arms:
            a = c["action"] if arm in ("action", "both") else dict(method="straight", speed=100)
            d = c["duct"] if arm in ("duct", "both", "blocked") else dict(count=0, width=0, depth=0)
            assert a["method"] in ("straight", "regather")
            values = [row["bin"], row["id"], arm, *(row[k] for k in keys), a["speed"],
                      int(a["method"] == "regather"), d["count"], d["width"], d["depth"], int(arm == "blocked")]
            yield " ".join(map(str, values))


def solve():
    with tempfile.TemporaryDirectory() as temp:
        exe = str(Path(temp) / "flow")
        subprocess.run([os.environ.get("CXX", "c++"), "-O3", "-std=c++17", str(root / "audit/flow.cpp"),
                        "-o", exe], check=True)
        result = subprocess.run([exe], input="\n".join(inputs()) + "\n", text=True, capture_output=True, check=True)
    solved = {}
    for line in result.stdout.splitlines():
        b, i, a, m, peak, flag, local, pa = line.split()
        solved[b, i, a, int(m)] = float(peak), int(flag), float(local), float(pa)
    return solved


def check(solved):
    base = list(csv.DictReader((data / "holdout.csv").read_text().splitlines()))
    assert len(base) == 5120 and len(solved) == len(names)*len(base)
    largest = [0.]*4
    for row in base:
        actual = solved[row["bin"], row["id"], row["arm"], 0]
        for j, k in enumerate(["peak", "moved", "line", "pressurePeak"]):
            largest[j] = max(largest[j], abs(actual[j]-float(row[k])))
    print("Maximum disagreement (peak N, flag, N/mm, Pa)", largest)
    if not all(v < 1e-7 for v in largest):
        raise ValueError("Independent mass balance disagrees with the JS results")
    fh = io.StringIO()
    w = csv.writer(fh, lineterminator="\n")
    w.writerow("bin,arm,variant,avgN,crossings,avgLine,flips,maxDeltaN,maxDeltaPa".split(","))
    for b in picks:
        for a in arms:
            original = [solved[b, str(i+1), a, 0] for i in range(512)]
            for m, variant in enumerate(names):
                runs = [solved[b, str(i+1), a, m] for i in range(512)]
                delta = [[abs(x-y) for x, y in zip(r, r0)] for r, r0 in zip(runs, original)]
                w.writerow([b, a, variant, "%.6f" % statistics.mean(r[0] for r in runs),
                            sum(r[1] for r in runs), "%.6f" % statistics.mean(r[2] for r in runs),
                            sum(r[1] for r in delta), "%.6f" % max(r[0] for r in delta),
                            "%.6f" % max(r[3] for r in delta)])
    return fh.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    how = parser.add_mutually_exclusive_group(required=True)
    how.add_argument("--write", action="store_true")
    how.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    text = check(solve())
    destination = data / "flow.csv"
    if args.write:
        destination.write_bytes(text.encode())
    elif text != destination.read_text():
        raise SystemExit("flow.csv differs")
    print("Cross-check and variants complete.")
