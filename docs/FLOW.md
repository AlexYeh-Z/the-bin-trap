# Pressure checks

[Equations](METHODS.md) · [Independent C++ code](../audit/flow.cpp) · [Python driver](../audit/flow.py) · [Comparison table](../data/flow.csv)

The checks below address numerical error and model choice separately. Agreement between programs cannot establish what a physical bag does.

## A hand calculation

At the centre of the round ranges, A = 0.02566 m², m_shell = 0.55 kg and U = 0.10 m/s. At peak speed, the pocket grows by about 2.57 litres per second. A 210 Pa deficit over this area would balance the shell by itself. Contact lowers the pressure needed for lift-off.

For a quick classification, first check whether D_wall at the start already exceeds shell weight. Then, at mid-travel, set

```text
available pressure = max(0, (m_shell g − D_wall) / A)
critical speed = Q(available pressure) / A
```

Mark a crossing if starting contact reaches the weight or U reaches the critical speed. This balances volumetric flow against instantaneous swept volume. It neglects gas storage, the pressure ratio in the mass balance, catches and a peak away from mid-travel. It is a way to check the solution order of magnitude. It is unsuitable as a safe speed limit.

The shortcut missed three round open-channel crossings and two round sealed ones, and added one round sealed crossing. All other flags agreed in the 5,120 holdout traces. The test uses the same drag and opening assumptions. [Per-case results](../data/rule.csv) · [Confusion counts](../data/rule-summary.csv)

## Independent gas amount

Use 1,024 intervals per stroke. The JavaScript model solves a quadratic for the square root of deficit. The C++ solver stores the mass as room-equivalent volume Ω and uses a different unknown. It recreates the geometry, movement, contact, film and threshold equations from the case inputs. It receives no force or pressure predictions.

```text
Ω(d,t) = (1 − d/p₀) [V₀ + A x(t) − V_inward(d)]
Ω(d_new,t_new) − Ω_old − Δt Q(d_new) = 0
```

The left side decreases monotonically on [0, p₀]. Bisect 52 times per step. The first variant sets V_inward = 0 and uses the baseline flow law. Across the 5,120 holdout trajectories, flags matched exactly. Maximum absolute disagreement with the nine-decimal exported values was below 10⁻⁷ in N, N/mm and Pa. This calculation is independent in implementation, with intentionally shared inputs and constitutive assumptions.

The [time-step check](../data/resolution.json) compares the full 1,024-step model with 4,096 intervals. Peak pull differences stayed below 0.004 N for the round bin and 0.008 N for the kitchen bin. No flags changed in this comparison. The per-step balance residual is in Pa m³. Peak deficit in the main holdout is 1.06 kPa, about 1.05% of ambient. The small-pressure assumption is a working approximation. It should be checked again outside these ranges.

## Change one assumption

![Threshold counts with a flexible liner, a different leakage exponent and a gap that closes on a clock.](../figures/sensitivity.svg)

- **Flex.** Higher pressure on the bag side can push film into the growing pocket. Subtract V_inward = 0.75 V₀ d/(200 Pa + d). This saturates below the initial volume. It changes gas storage while leaving A, grip and drag fixed. No membrane dynamics or strain energy model is fitted.
- **Exponent.** For the base and temporary edge paths, replace √(2d/ρ) with √(2 × 100 Pa/ρ) × (d/100 Pa)^0.65. It matches baseline at 100 Pa. Leave the linear and channel terms unchanged. The alternative is motivated by the range of power-law models in [NIST CONTAM](https://nvlpubs.nist.gov/nistpubs/TechnicalNotes/NIST.TN.1887r1.pdf), with the matching pressure selected for this study.
- **Timed.** Replace the temporary opening’s exp(−x/(Lλ)) with exp(−t/(1.5 s × λ)), starting at the first movement. Long, slow pulls can now lose their air path earlier. The round reference and chosen round technique do not add an edge path, so the timing variant leaves them unchanged.

The exponent variant changes 40 kitchen direct lift flags. Its largest individual change in peak pull exceeds 16 N. The timed variant adds 25 kitchen crossings with the selected technique, even though mean peak force rises by less than 1 N. Do not treat time-step convergence as evidence for a particular leak law.

## Recheck

```sh
python3 audit/flow.py --verify
```

Python uses only its standard library. Set `CXX` to a C++17 compiler executable if needed. The driver builds into a temporary directory, compares every rigid run against the saved main rows, and checks the summaries of all four variants. Use `--write` to refresh the table after an intentional change. The direct code hard-codes the two reference geometries and time grid so edits to those values in the main study should trigger a deliberate second review.
