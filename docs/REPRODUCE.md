# Reproduce version 1.0.0

[Study](../README.md) · [Data](DATA.md) · [Field log](PROTOCOL.md) · [Release downloads](https://github.com/AlexYeh-Z/the-bin-trap/releases/tag/v1.0.0)

## Read without installing anything

Download `index.html` from the release and open it locally with JavaScript enabled. Switch language at the top. The reader contains the solver, font, selected settings and all 1,024 holdout inputs. It opens CSV files locally and never transmits them. Links to the repository and guide need a connection. The print guide has its blank AcroForm on page 7 and Chinese summary on page 8.

If you downloaded the bundled archive, check it beside its checksum file before unzipping.

```sh
shasum -a 256 -c the-bin-trap-v1.0.0.zip.sha256
unzip -t the-bin-trap-v1.0.0.zip
```

## Numerical study

Run from the root of a release checkout. Node.js 20+ is sufficient for the JS study, reader build, models, vector figures and tests. There are no npm installation steps for this part. The reference environment uses Node 26.15.0.

```sh
npm test
npm run verify
npm run example
node tools/check-log.js examples/observer.csv
```

Tests cover a sealed analytical limit, conservation, units, grip-only changes, matched airflow, sampling, every saved outcome and exception, censored logs and release integrity. Verification rebuilds 40 outputs in a temporary directory and compares them byte for byte. It consumes the existing `data/flow.csv` for one figure. The optional checks below reproduce that independent table, PDF and movies. Different math libraries can change a last bit, so a byte mismatch needs numerical inspection.

To intentionally refresh the saved numerical outputs use `npm run reproduce`. To separate the screen from evaluation, run in this order.

```sh
npm run screen
node study/run.js evaluate
npm run build
```

The first command writes the screen and selection, the second consumes the saved selection without refitting, and the third builds the meshes, figures and reader. Run the independent calculation again when changing the model and rebuild the figure afterwards. Update reported values in text explicitly.

## Checks outside the main implementation

Python 3.9+ with its standard library is sufficient for the artifact review. The flow check additionally needs a C++17 compiler such as clang++ or g++. The driver uses `c++` unless `CXX` names another executable.

```sh
python3 audit/review.py
python3 audit/flow.py --verify
```

The first re-aggregates the CSV rows, checks force identities, screen choices, mesh orientation and topology, volume increments and vector structure. The second compiles the separate bisection model in a temporary directory. It computes four variants for each of 5,120 holdout rows. Use `python3 audit/flow.py --write` only to replace that table intentionally. [Interpretation](FLOW.md)

## Optional media and browser checks

The following developer packages are only for rendering, integration tests and PDF conversion. Use a recent Node release supported by these native packages, a Chromium browser and system fonts covering Latin and Simplified Chinese. The reference renderer used Microsoft Edge on macOS. Playwright checks `BROWSER_BIN`, then the standard macOS Edge path, then its own Chromium installation.

```sh
npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100 sharp@0.35.5 playwright@1.62.1
npx playwright install chromium
npm run test:browser
node tools/movies.js --preview
npm run movies
```

The Playwright test uses fresh, offline tabs. It covers two languages, 20 viewport widths, playback, reduced motion, keyboard travel, counterexamples, re-opening a sealed passage, imported log errors and downloads. `SNAPSHOT_DIR` optionally saves full-page captures. Movie generation reads the same motion traces and drawing functions. Each WebP carries source attribution in XMP. Fonts and rasterisers can alter pixels across machines.

## Optional print guide and forms

Use Python 3.12 for the reference PDF tools. The guide builder requires Playwright as above. The converter uses pypdf and Node only.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install pypdf==6.21.4
PYTHON=.venv/bin/python npm run brief
mkdir -p local
.venv/bin/python tools/from-form.py local/filled.pdf local/trial.csv
node tools/check-log.js local/trial.csv 10
```

The final two commands assume you have a saved interactive worksheet. For a smoke test use `PYTHON=.venv/bin/python node tools/brief.js --proof` and pass the temporary `build/proof.pdf` to the converter with a new ignored output path. That test copy contains arbitrary repeated field values for checking appearances. Never submit it as field data.

The builder checks page margins, matches all 100 canonical fields to their page widgets, loads a disposable filled copy and verifies saved appearances. Inspect the rendered PDF before distributing a rebuild, especially the Chinese page and form alignment. Browser timestamps and platform font embedding can change the binary.
