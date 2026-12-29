# Data dictionary

[Method](METHODS.md) · [Reproduction](REPRODUCE.md) · [Physical observations](PROTOCOL.md)

Everything in [data](../data) is simulated. The two filled [examples](../examples) are invented parser fixtures. The blank template is for optional observations. An ID is meaningful only together with the bin and the sample set. Join paired rows using `(bin, id)` within that set.

## Inputs

[Screen](../data/screen-inputs.csv), [holdout](../data/holdout-inputs.csv) and [stress](../data/stress-inputs.csv) share a header. Each row is the background for every arm in a paired comparison. There are two bins and respectively 96, 512 and 192 inputs per bin. The [protocol](../study/protocol.json) defines the limits, multipliers and seeds.

| Column | Meaning and units |
| --- | --- |
| bin, id | `round` or `kitchen` and a one-based integer |
| fraction | Effective piston area divided by plan area |
| startup, fade | Initial drag multiplier and fraction of steady drag lost over the stroke |
| wrinkle, life | Initial fraction of available edge area and persistence in strokes |
| regather, pinch | Sharing width divided by initial width for the two edge techniques |
| open | Available fraction of nominal channel flow capacity |
| extra | Signed contact change at the full allowed profile envelope |
| darcy, minor | Darcy friction factor and local loss coefficient |
| shell, load | Moving empty shell mass and loaded liner mass, kg |
| leak, gap | Existing and additional effective opening areas, mm² |
| conduct | Linear volumetric conductance, mL/(s Pa) |
| pocket | Effective initial volume, mL |
| drag | Wall sliding resistance scale, N |
| grip | Total effective sharing width for a broad grip, mm |

The adverse set multiplies leak by 0.6, conductance by 0.5, drag by 1.38, channel availability by 0.35, wrinkle by 0.3, life by 0.42 and regathered width ratio by 0.86. It adds 0.20 to the contact coefficient. The set tests several assumptions together on new inputs.

## Results

The [holdout rows](../data/holdout.csv) have 5,120 entries. The [adverse rows](../data/stress.csv) have 1,920. An arm is `direct`, `action`, `duct`, `both` or `blocked`. Direct and blocked use reference speed. Blocked uses the same strip envelope as duct. The [selected settings](../data/selected.json) were chosen on screen cases.

| Column | Meaning and units |
| --- | --- |
| peak, excess | Peak hand force and that peak minus loaded bag weight, N |
| reaction, threshold | Peak upward reaction on the shell and threshold, N |
| moved | 1 if the computed reaction reaches shell weight, otherwise 0 |
| cross, crossTime | First sampled crossing, mm and s from motion onset. Zero means at startup. Blank means no crossing |
| line, grip | Peak film load in N/mm and effective sharing width in mm |
| at | Travel at peak hand force, mm |
| work | Integral of extra resistance over the starting stroke, J |
| pressurePeak, airPeak | Maximum deficit in Pa and maximum air force in N |
| peakAir, peakDrag, peakRim | Components **at the hand peak**, N. Their sum need not equal peak reaction |
| area | Effective area, m² |
| equivalentArea | Extra channel equivalent area only, mm² |
| seconds | Preparation plus prescribed stroke, s |

[Holdout](../data/holdout.json) and [adverse](../data/stress.json) summaries give arithmetic means, medians and differences from direct. The 10th and 90th percentiles use linear interpolation at rank (n−1)p. They describe a spread of paired changes, not confidence bounds. `noWorse` includes ties on all three goals. `neitherCrossed` and `meanPeakChangeNeither` show how conditioning on two non-crossings changes the effort summary.

The [holdout exceptions](../data/holdout-exceptions.csv) and [adverse exceptions](../data/stress-exceptions.csv) retain every non-reference case that crosses or worsens at least one goal. Differences are trial minus direct. `stillCrosses` means both crossed. A 10⁻⁸ numerical margin ignores floating-point ties. The exceptions file is deliberately selective, so do not use its row count as the denominator.

## Screen and challenges

| File | Use |
| --- | --- |
| [candidates](../data/candidates.csv) | Eligibility, envelope in mm², total time, average metrics, score and selection flag. Rejected scores are empty |
| [preferences](../data/preferences.csv) | Hand, movement, film weights in that order. Regret is the equal-weight pick’s excess loss under the alternative weights |
| [stability](../data/stability.csv) | First-place counts in 500 paired screen resamples and loss above the best screen value |
| [controls](../data/controls.csv) | Named variation and comparator, mean outcomes and matched changes. Prevented and added count opposite flag transitions |
| [blockage](../data/blockage.csv) | Channel-only results at fixed fractions of flow capacity |
| [contact](../data/contact.csv) | Channel-only results at fixed contact adjustments |
| [interactions](../data/interactions.csv) | Both − action − duct + direct, per metric. Positive for overlapping improvements |
| [margins](../data/margins.csv) | Air-only balance in Pa, initial contact crossing and minimum width ratios to avoid higher line load |
| [tolerance](../data/tolerance.csv) | Counts beyond absolute force and relative line-load reporting margins |
| [near-lift](../data/near-lift.csv) | Counts below, within or above a ±10% band around shell weight |
| [width](../data/width.csv) | Cases with higher line load when only the sharing width is reassigned |
| [map](../data/map.csv) | Two 37 by 25 grids of leak area and wall resistance with other inputs at midpoint |
| [action-check](../data/action-check.csv) and [time-budget](../data/time-budget.csv) | All holdout actions including slower excluded ones, then best code at each additional time allowance |
| [rule](../data/rule.csv) and [rule-summary](../data/rule-summary.csv) | Starting contact flag, available pressure in Pa, critical mm/s and shortcut classification versus actual model flag |
| [resolution](../data/resolution.json) | Balance residuals and differences after quadrupling temporal resolution |
| [flow](../data/flow.csv) | Independent C++ summaries. Flips and maximum changes compare each variant with that implementation’s rigid solution |

## Reader exports

The reader saves **two** complete, synthetic traces per CSV, side A for direct and B for the chosen comparison. Case 0 denotes the midpoint. An edited row identifies its starting example. Save changed inputs separately to recreate every slider setting. `t` is seconds from motion onset, `x` mm, `v` mm/s, `a` m/s², `deficit` Pa, `air,drag,rim,force,R` newtons, `gap` equivalent mm², `flow` L/s and `line` N/mm. `crossed` stays 1 after the first crossing even if the instantaneous reaction later falls. The direct speed is 100 mm/s.

Do not import a model trace as a field log. Use [the paired worksheet schema](PROTOCOL.md) for observations.
