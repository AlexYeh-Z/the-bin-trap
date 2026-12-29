# Contributing

A result that contradicts the model is useful. Keep incoming observations separate from simulations.

## Observations

Read the [clean trial protocol](docs/PROTOCOL.md). No household waste, failure testing, forcing stuck bags or permanent changes. A partial event log is welcome. Do not repeat an unsafe trial to fill a pair.

Copy the [template](examples/blank.csv) to a local, ignored directory such as `local/`. Use `field` for real records. Keep the order, report all starts including stops and distinguish the moving shell from the outer housing. Use a new file for each bin or contrast.

```sh
node tools/check-log.js local/trial.csv 10
```

Use a realistic bound for your instrument in place of 10 gf. Omit force if you cannot measure it consistently. Include the number of starts, paired completions, event counts and any reason for missing readings. Disclose AB versus BA differences if apparent.

Open an observation issue with an anonymous summary. An issue is public. Leave out identifying images, locations, serial numbers, faces, personal file paths and raw videos. Keep completed forms and notes private. Do not commit personal records, including inside `data/` or `examples/`.

## Numerical results

Include the version, solver, family, input set, case ID and changed parameter. Compare against the same background inputs and include an example that gets worse. Identify additional assumptions. Keep screen and evaluation separate. If a result informs a new choice, evaluate that revision on fresh inputs.

Before a pull request run the [reproduction checks](docs/REPRODUCE.md). New data containing only fabricated examples belong in `examples/` with `demo` on every row. New code, text, diagrams and model assets should be original or carry compatible notices. Preserve the existing license and the bundled font’s license.
