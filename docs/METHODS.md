# What the model can answer

[Overview](../README.md) · [Boundary cases](FINDINGS.md) · [Independent solver](FLOW.md) · [Evidence](SOURCES.md)

For a given motion relative to the wall, how much force must the hand supply, when could the shell leave the floor, and how much film shares the pull? This is a low-order, one-dimensional model of the **start** of removal. All input distributions are design assumptions. No household force histories or failure rates entered the study.

The portable reader runs [the same solver](../src/pull.js) as the study. [Protocol JSON](../study/protocol.json) gives the constants, ranges, candidate grids, seeds and selection rule. It is a reproducibility record. No external preregistration is claimed.

## 1. Draw the boundaries first

| Quantity | Small round | Kitchen rectangle |
| --- | ---: | ---: |
| Idealised inside section | Ø 220 mm | 320 × 235 mm |
| Height | 260 mm | 460 mm |
| Equivalent straight-sided volume | 9.88 L | 34.59 L |
| Initial travel L | 90 mm | 140 mm |
| Moving shell mass | 0.26–0.84 kg | 0.78–2.05 kg |
| Bag and contents | 0.24–0.78 kg | 0.48–1.55 kg |
| Effective initial pocket volume | 140–680 mL | 250–1,450 mL |
| Existing equivalent air area | 48–204 mm² | 85–355 mm² |
| Linear leakage | 0.9–4.8 mL/(s Pa) | 1.6–7.7 mL/(s Pa) |
| Sliding drag scale | 0.65–3.6 N | 1.5–7.9 N |
| Effective reference width | 85–210 mm | 120–300 mm |
| Additional available air area | 100–235 mm² | 160–365 mm² |

The moving shell is whichever part would come up, possibly only the removable inner pail. Gross shell mass is held constant across the digital comparisons including the strips. The hand carries the loaded liner from the start. A real bag seated on the floor has a load-transfer phase the calculation skips. The model begins at incipient sliding with that load transferred. A crossing at 0 mm means the assumed starting resistance alone is sufficient.

Geometry enters through projected area, travel, path length, envelope limits and shape-specific ranges. Corners, rim catches and taper are not resolved geometrically. A tapered drawing is schematic. Do not interpret the difference between families as a causal effect of rectangularity.

## 2. Prescribe a smooth starting pull

Use SI internally. Write the peak speed as U, time as t, duration as T = 2L/U and progress as u = t/T.

```text
x(t) = L [u − sin(2πu)/(2π)]
v(t) = U [1 − cos(2πu)] / 2
a(t) = π U sin(2πu) / T
```

Speed and acceleration vanish at both ends. The preparation cost is added to elapsed time before the pull. It creates no pressure pulse. The reference uses a fully released rim, broad grip, smooth wall and U = 100 mm/s. The prescribed stroke stops after the starting distance, even if a later catch could still occur. The animation aligns **travel**, not elapsed seconds. For example, at half travel the two actions can be at different times.

## 3. An expanding pocket supplied by leaks

The effective area A is 49–86% of the plan area. We use the same A for swept volume and pressure force, so pressure work is consistent with displacement. The cavity volume is V = V₀ + Ax. Pressure deficit d is ambient pressure p₀ minus cavity pressure. Start at d = 0. Use p₀ = 101325 Pa, outside density ρ = 1.204 kg/m³ and a uniform, isothermal pocket.

Express incoming volume at ambient conditions. The square-root path models an equivalent opening. A parallel linear term represents diffuse leakage. We choose their scales without fitting.

```text
E = E_base + E_edge(x) + E_channel
B = E √(2/ρ)
Q(d) = B √d + k d
d[(p₀ − d) V]/dt = p₀ Q(d)
```

Here E is in m² and already includes discharge losses. A nominal crack measured with a ruler cannot be inserted as E without a loss model. Multiply mm² and mL/s by 10⁻⁶ for SI. The model neglects air inertia, spatial pressure gradients, thermal transients and sound propagation. The parallel linear term is a modelling option, not a measured material property.

For step h and swept volume ΔV, use incoming flow at the end of the step. With y = √d_new the balance is a scalar quadratic.

```text
a₁ = V_new + p₀ h k
b₁ = p₀ h B_new
c₁ = V_old d_old + p₀ ΔV
a₁ y² + b₁ y = c₁
y = 2 c₁ / (b₁ + √(b₁² + 4 a₁ c₁))
```

Take y = 0 when c₁ = 0. This is the nonnegative root in a form stable near equal pressures. Check each step against conservation. A sealed pocket recovers pV = constant. A second implementation solves directly for the air amount by bisection. [Flow checks](FLOW.md) cover compliance, a different leakage law and movement versus time as the cause of gap closure.

### Technique changes the inlet and the grip

Let f = x/L, success s range from 0 to 1, and persistence λ from 0.18 to 1.9 strokes. E₊ is the extra available area. A visible opening may stop short of the base. A small s represents that case.

| Method | E_edge | Effective width relative to reference | Setup |
| --- | --- | ---: | ---: |
| Broad start | 0 | 1.00 | 0 s |
| Draw slack inward, gather broadly | s E₊ exp(−f/λ) | 0.86–1.10 | 0.8 s |
| Keep one side pinched | s E₊ | 0.21–0.52 | 0.4 s |

Holding an opening constant and shrinking the width are deliberate assumptions in the pinch comparison. The method is included to expose a trade-off. No one should test film failure. Area, lifetime and grip width are independent in the sweep, although they may covary in a real bag.

### Design adds a separate enclosed path

For n passages of internal width w, depth h, length ℓ and hydraulic diameter Dₕ = 2wh/(w+h), use the loss approximation

```text
E_channel = availability × nwh / √(K + f_D ℓ/Dₕ)
```

Availability is a multiplier on flow capacity (0.2–1), K covers entry, exit and other local losses (1.5–4.2), f_D is an assumed Darcy friction factor (0.024–0.072). The input model uses a constant aggregate coefficient for each case. It does not resolve laminar transition or changing Reynolds number. The sealed version sets only this path to zero. Assume a common downstream pocket, adequate end clearances and no leakage through the strip itself.

A straight passage has a 2 mm wall and an outer envelope (w + 4)(h + 4) in mm². Use length equal to bin height minus 12 mm. Envelope area, summed over channels, gives S. The contact assumption uses the full bounding rectangle even though the displayed corners are rounded. See [the specimens](../models/README.md).

## 4. Calculate three different outcomes

Weight uses g = 9.80665 m/s². The sliding drag scale D changes by a signed fraction ε times S/S_limit. The startup factor b ranges from 1.12 to 1.95. Contact declines with travel by a fraction c from 0.25 to 0.75. The assumed initial decay length is 6 mm. We do not attempt a full static friction law.

```text
D_wall = D (1 + ε S/S_limit) (1 − c f) [1 + (b − 1) exp(−x / 6 mm)]
R      = A d + D_wall + F_rim
H      = m_bag (g + a) + R
N      = m_shell g − R
J      = H / W_effective
```

- **Effort.** Report max H, excess max H − m_bag g and extra work ∫R dx over the starting stroke. The integral uses a trapezoidal rule. In a field measurement, subtracting the loaded bag’s resting reading still leaves acceleration. Do not add the separately maximised pressure and contact forces.
- **Shell.** R acts upward on the shell. First lift is the first sampled N ≤ 0. Before crossing, the floor supplies the remaining normal force. Beyond it, these are stationary-shell demands only. There is no prediction of the shell’s subsequent trajectory. Stop any real trial immediately if it moves.
- **Film.** Report maximum J in N/mm. W is the sum of effective widths carrying the load, not the bag circumference. If W₂/W₁ ≥ H₂/H₁, the new peak line load cannot rise for a constant width in each trial. Thickness, tears, stress concentration, handle failure and seams require other measurements. There is no conversion to failure probability.

ε ranges from −0.12 to +0.36. Both signs are possible because a profile might separate film from the wall or add contact pressure. A positive change is more common **by construction**. No contact change makes a larger parallel opening mechanically non-worsening at the same motion. Grip changes alone have no feedback on friction. We do not infer a new material response from these identities.

All main runs have F_rim = 0. A separate obstruction adds a Gaussian pulse F₀ exp(−((x − 9 mm)/4 mm)²) with F₀ = 6 or 14 N. For an off-centre sensitivity only, reduce the threshold to ⅔ of shell weight. A vertical resultant displaced by half the base half-width gives this moment balance about the opposite edge. Real bins can slide, tip, flex, remain latched or be supported by a cabinet.

## 5. Screen, freeze, replay

Use independently shuffled Latin hypercube columns with uniform within-stratum draws and a seeded xorshift32 generator. The two bins use separate seeds. Inputs are rounded to nine decimals before simulation. Within one case, every intervention shares all background values. This is variance control for a synthetic experiment, with no claim of population sampling.

For each bin, screen 96 cases. Compare the 12 action settings and 84 rectangular designs plus the smooth reference. Reject excess time or occupied space before ranking. The round bin allows 2.00 extra seconds, 450 mm² envelope, 12 mm thickness and 54 mm total face width. The kitchen bin allows 2.55 seconds, 830 mm², 14 mm and 82 mm. These are explicit design choices. The envelope budgets use roughly 1.2% of plan area.

For a trial and a matched reference let H* and J* be peak values. Minimise the average of these three dimensionless terms with equal weight, then average across cases.

```text
trial H* / (trial H* + reference H*)
1 if the shell reaches lift-off, otherwise 0
trial J* / (trial J* + reference J*)
```

Each term is bounded between 0 and 1. Equal weights are a declared preference. Grip and force are related, so when width is unchanged effort effectively enters twice. A threshold flip can matter more than a small continuous change. Ties favour a shorter total time, a smaller envelope, then the candidate code. The reference is eligible in both searches.

Choose technique and design independently. Combine without further tuning. Evaluate the frozen choices on 512 new rows and a separate 192-case adverse set per family. Reweighting, screen resampling, tolerance bands, altered budgets and counterexample selection are diagnostics. None replace the frozen picks. [Detailed comparisons](FINDINGS.md) include the near-ties.

## 6. What would falsify the mechanism?

A fixed, guarded clean laboratory rig could record relative travel, differential pressure and force simultaneously. At matched wall contact a real through-path should reduce the pressure component when inflow is limiting. If pressure stays near ambient throughout a hard pull, seek contact or a snag. If the measured change in force greatly exceeds A times the pressure change under matched acceleration, the constant-area or constant-contact approximation has failed. The [household protocol](PROTOCOL.md) records outcomes without claiming to identify these latent parameters.
