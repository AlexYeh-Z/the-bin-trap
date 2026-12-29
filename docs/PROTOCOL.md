# A clean, paired field test

[Blank sheet](../examples/blank.csv) · [Fillable guide, page 7](../output/pdf/the-bin-trap.pdf) · [No-scale demo](../examples/observer.csv) · [Scale demo](../examples/synthetic.csv)

The question is whether one change lets you remove a **clean, light** liner with less effort, less bin movement and no new damage. There are no household observations in this repository. Keep a failed attempt in the log.

## Prepare once

1. Choose a small round wastebasket or a rectangular kitchen bin. Identify what might rise, including a removable inner pail. Use a stable, empty, dry bin on a clear level floor. A cabinet-mounted, latched or very large bin is outside the test.
2. Use a new clean liner for each attempt and the same small amount of soft dry cloth. Check that the bin is smooth, dry and undamaged before the series. Inspect the liner before each attempt. Never use real waste, sharp items, compacted contents or a heavy load.
3. Use the same bag type, load placement, settling time, starting height, grip style, bin and operator. Record differences. If useful, note the empty moving shell mass on the worksheet. No weighing is necessary to record movement, slipping or damage.
4. Keep the full cuff free on **both** attempts. Remove it from all clips and corners before starting. Never put a hand or tool down the gap, puncture the bag, modify the bin, hold the bin down or jerk a stuck bag. Do not try to provoke a tear or find a maximum capacity. Skip the procedure if it would require an awkward lift. [Ergonomics background](SOURCES.md)

## Choose one comparison

For each home pair, A is a comfortable smooth, vertical start with the bag gathered broadly. The speed should be easy to control. The numerical settings are not instructions for a physical trial.

| File code | B changes | Keep alike |
| --- | --- | --- |
| `speed` | Start more slowly | Same broad grip, no deliberate edge gap |
| `edge` | Gently draw slack inward at one edge, then gather broadly before pulling | Similar lifting pace and sharing width |
| `combo` | Open an edge, regather and start more slowly | Same broad grip and travel goal |

For round bins, check the whole circumference for a fold. For rectangular ones, check the four corners separately. A fold may close as soon as the grip changes. Do not keep a gap open by putting fingers between a moving liner and the wall.

Use one file per family, setup and comparison. For up to six pairs alternate the order as **AB, BA, BA, AB, AB, BA**. This balances order across six pairs. It does not remove learning or fatigue, particularly if the series ends early. Rest between pulls. Use identical fresh liners to reduce carryover. Stop whenever needed and leave unattempted rows blank.

## What counts as an observation?

- **Done** means the clean bag has cleared the rim in one controlled attempt without shell movement, slip or loss of integrity. End the trial gently and put the load down. The field comparison covers full removal. If you measure just the first 90 or 140 mm, keep those readings separate from full-removal peaks.
- **Stop** immediately at unusual resistance, bin lift, tilt, slide, slipping, damage or discomfort. Set down the load if possible without forcing it. Do not complete the motion for a scale reading. Resolve any hazard before another trial, or end the series.
- A helper may watch the base from a safe distance. Do not put fingers or feet under the bin. Inspect each liner visually before and after. If a mark is found only after a completed pull, record it. If the film has a new tear or hole, use `stop` even when discovered afterwards. Record uncertainty rather than assuming an unchecked bag is intact.
- A visible gap by the rim is a qualitative observation. Do not infer base pressure from it. Optional seconds run from the start of preparation for the arm to completion or stop. For an edge-only pair, keep actual lifting pace alike even though preparation time differs.

### Optional effort measurement

Use an appropriate tared force gauge or luggage scale with a smooth, broad carrying support only if it preserves the grip and can be used comfortably. Never hang thin film directly from a sharp hook. With a light load and suitable setup, record the resting equivalent mass of the loaded liner and the peak during the attempt. A kg-equivalent display reads 1,000 gf per displayed kg under the conventional conversion. Do not mix units. A slow display can miss a peak. If recording is unreliable leave the number blank.

The resting and pulling readings need the same tare, including any strap. Skip the force comparison if the measuring arrangement changes how the bag is held. The residual includes acceleration. A negative excess is flagged for review, never silently clipped.

## Worksheet and CSV

The [offline reader](https://github.com/AlexYeh-Z/the-bin-trap/releases/download/v1.0.0/index.html) creates a template for the selected bin and change. The committed blank defaults to `round,edge`. Keep the header and 12 rows even when stopping early. Use plain text with comma separators, a decimal point, no units in numeric cells, no extra columns or quotes. Leave the last eight cells empty for a skipped row.

| Column | Enter |
| --- | --- |
| `source` | `field` for observations. Leave examples as `demo` |
| `bin` | `round` or `kitchen`, constant within the sheet |
| `contrast` | One change code, constant within the sheet |
| `pair,order,arm` | Keep the prefilled sequence |
| `load_g` | Optional resting mass of bag and load, in g |
| `peak_gf` | Optional observed peak in gf. On a stop it is a partial reading only |
| `end` | `done` or `stop` |
| `lift` | 1 for **any** movement of the shell including tipping or sliding, 0 otherwise |
| `slip` | 1 for a slipping grip or liner, 0 otherwise |
| `film` | `ok`, `mark`, `hole`, `tear` or `unknown`. Record the most severe new observation |
| `gap` | `held` through the start, `closed`, `none` seen or `unknown` |
| `seconds` | Optional positive duration through completion or stop |

The paper worksheet has two optional metadata entries, shell mass and per-reading error bound. Set the bound separately in the reader. To avoid transcription, save a completed **interactive** copy locally, install pypdf as in [Reproduce](REPRODUCE.md), then run the converter on your own copy.

```sh
python3 tools/from-form.py local/filled.pdf local/trial.csv
node tools/check-log.js local/trial.csv 10
```

The converter recognises this edition’s original 100 fields and will not overwrite an existing CSV. Enter the codes exactly as given. Printing a PDF to a new PDF can flatten its fields. The browser itself only opens CSV files. None of these tools uploads observations.

## Read the results

1. Count all attempted A and B rows, incomplete pairs, stops, movement, slips and film findings. A stop can coincide with a movement or damage event. Unknowns remain separate. Do not report a blank row as a success.
2. For a completed pull with both readings, estimated excess in N is `0.00980665 × (peak_gf − load_g)`. For each pair with two such pulls, subtract A from B. Negative values favour B. A pair with a stop supplies no force difference. A pair with missing readings can still supply event information.
3. If each of the four instrument readings has absolute error at most e gf, the conservative difference bound is ±4e × 0.00980665 N. At e = 10 gf this is ±0.392 N. This example bound does not cover a missed peak, timing, changing posture or calibration bias outside the bound. Use an appropriate value for the instrument. Without one, report the readings without a confident sign claim.
4. Compare time where both completed and have times. Report the number of paired force readings alongside the number of starts. The complete pairs may be an unusually easy subset. Inspect AB and BA directions before pooling. Do not extrapolate from a handful of pairs.

In the [synthetic example](../examples/synthetic.csv), two pairs have stops. The four remaining differences average −0.456 N. At 10 gf per reading, two decrease beyond the bound, one is unresolved and one increases. The [second example](../examples/observer.csv) ends after two pairs. Its absence of a force estimate is intentional.

## Design comparisons in a controlled lab

Use `channel` for a smooth reference against an open profile, or `sham` for **A sealed, B open** on matched external profiles. Hold shell mass and centre of mass as well as insert placement constant, verify the passage independently, and keep the motion comparable. This log describes freely standing trials only. Instrumented, supported tests require a separate record with a clearly different boundary condition. The [STL specimens](../models/README.md) are for digital geometry inspection. The household test requires no installation or fabrication.
