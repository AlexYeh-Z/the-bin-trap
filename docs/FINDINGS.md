# Where the advice changes

[Front page](../README.md) · [Calculation](METHODS.md) · [Flow alternatives](FLOW.md) · [Raw rows](DATA.md)

These are sensitivity tests of explicit assumptions. All count differences use the same background inputs within a pair. The main comparison uses 512 cases per family. A case can improve one measure and worsen another. A different weighting or a different distribution of homes could change the recommendation.

## 1. Separate speed from air access

Start with the same fully released rim. Change only the peak speed, then add a temporary air path while gathering broadly. The last column holds the same gathering assumptions but gives the extra gap zero conductance.

| Bin | Direct 100 mm/s | Broad 65 mm/s | Edge then gather 65 mm/s | Gap fails at 65 mm/s |
| --- | ---: | ---: | ---: | ---: |
| Round · average peak N | 12.23 | 9.72 | 8.95 | 9.72 |
| Round · crossings | 324 | 205 | 145 | 205 |
| Kitchen · average peak N | 27.05 | 20.81 | 18.78 | 20.81 |
| Kitchen · crossings | 292 | 145 | 87 | 145 |

At equal speed the added path accounts for 60 fewer threshold crossings in the round cases and 58 fewer in the kitchen cases. The failure column exactly recovers broad-pull forces because the model gives grip width no effect on the pocket or drag. The time and film costs can differ. [Controls](../data/controls.csv)

## 2. What the time constraint buys

Ten action candidates fit the round allowance and nine fit the kitchen allowance. Of 85 wall choices including the smooth reference, 33 and 66 fit the respective envelopes. The [candidate ledger](../data/candidates.csv) retains even the rejected settings. No results are assigned to excluded candidates in that screen.

For the round bin the selected 50 mm/s broad pull and 65 mm/s edge operation have very similar holdout results. The edge version averages 8.95 N versus 8.99 N but gives 145 versus 143 crossings and a higher average peak line load. For the kitchen bin the 50 mm/s broad start is just outside the screen’s time limit. It averages 18.90 N with 95 crossings, compared with 18.78 N and 87 for the selected edge operation.

With four extra seconds available, both shapes favour opening an edge and gathering at 50 mm/s. The ordinary speed screen favours the slowest feasible settings in many conditions. That is largely a consequence of dynamic pressure loss and acceleration falling with speed. It does not establish an optimal human lifting speed. [Time limits](../data/time-budget.csv) · [Unfiltered actions](../data/action-check.csv)

On the 96 screen rows, giving only peak force or only shell movement a vote chooses a one-sided grip at 65 mm/s for the kitchen bin. Giving equal weight to film load changes that choice. Each baseline pick won all 500 resamples of its own screen. Resampling the **same cases** says little about how well the inputs represent a household. [Weights](../data/preferences.csv) · [Resampling](../data/stability.csv)

## 3. The film can lose even as the hand wins

Keeping one edge pinched preserves a larger path by construction. At 65 mm/s the kitchen comparison against regathering cuts average peak force by 0.67 N, while average line load rises from 0.098 to 0.271 N/mm. The model assumes a much smaller working width for the pinch. It makes no prediction about tearing.

Among broad-grip kitchen trials, inspect [case 178](../figures/film.svg). Both pulls stay below the movement threshold. Peak force goes from 19.251 to 18.090 N. The effective width falls from 247.97 to 217.30 mm. To avoid increasing the line load at that force the film would need at least 233.0 mm of effective width. The two peaks occur at different travel positions. Width is difficult to measure in a folded bag.

| Kitchen action versus direct | Lighter pull and higher line load | Also below lift-off in both |
| --- | ---: | ---: |
| Any change above floating-point tolerance | 45 | 37 |
| Pull lower by >0.2 N, line higher by >5% | 2 | 2 |
| Pull lower by >0.5 N, line higher by >10% | 0 | 0 |

Cases 178 and 246 pass the middle test. These are post-screen display margins. Changing the margin changes the story. [Margin sweep](../data/tolerance.csv) · [Width sweep holding the forces fixed](../data/width.csv)

## 4. Venting and contact compete

![Two sweeps of starting drag against existing air access.](../figures/map.svg)

The diagram holds all but two inputs at the midpoint. Increasing existing air access moves right. Increasing sliding drag moves up. The small amber region identifies a profile that adds enough contact to reach lift-off where a smooth wall would stay down. The figure is a map of model inputs, not a sizing chart.

- At unchanged wall drag, adding a channel increases peak force in **zero** cases. At a contact coefficient ε of +0.36 the counts become **150 round** and **115 kitchen** cases. [Contact sweep](../data/contact.csv)
- Against a blocked profile, opening the same path prevents 116 round and 168 kitchen crossings and adds none. A sealed insert itself raises peak demand in 384 cases per shape because three quarters of the chosen ε range is positive. [Blockage](../data/blockage.csv)
- Against the smooth reference, the selected open profile adds six round and five kitchen crossings. In round case 27, starting reaction reaches 6.039 N with the strip versus a 6.004 N shell weight. This is a marginal call. The reader highlights forces within 10% of the threshold. [Near-threshold counts](../data/near-lift.csv)
- Compared with the selected technique alone, combining it with the selected channels prevents 42 and 24 crossings but adds 16 and 15 others. Some cases cross in both trials. Mean peak reductions of 0.29 and 0.47 N mask 230 and 236 increases. Both changes can relieve the same pressure component, so do not add their separate gains. [Interactions](../data/interactions.csv)

Before attributing a gain to ventilation, compare identical outer profiles with and without through-flow. Before recommending the profile, compare with no insert as well.

## 5. A stopped pull is information

The total predicted mean peak reduction from changing technique is 3.24 N for the round family and 8.26 N for the kitchen family. Keep only pairs where neither bin would move and those differences shrink to **1.29 N over 188 pairs** and **3.45 N over 220 pairs**. This is a selection effect within synthetic data. A free household trial cannot supply the missing stationary-shell peaks. Retain every attempt in the event counts and describe which pairs supplied force. [Per-arm summaries](../data/holdout.json)

## 6. Harder cases and unmodelled motions

The adverse sweep starts from 192 independent draws per shape. It reduces equivalent leakage, conductance, extra gap, openness, gap lifetime and sharing width while increasing drag and strip contact. The protocol lists the exact multipliers. It changes many inputs together on purpose.

| Adverse cases reaching lift-off | Direct | Technique | Channels | Both |
| --- | ---: | ---: | ---: | ---: |
| Round | 175 | 123 | 166 | 122 |
| Kitchen | 176 | 125 | 167 | 118 |

Even the better combination crosses in over half the adverse cases. With a separate imposed rim snag in the ordinary 512 rows, 493 and 473 combined cases cross. A two-thirds tipping threshold raises the direct counts from 324 and 292 to 427 and 432. These challenges show why the field trial stops at **any** movement. They do not estimate snag or tipping frequencies. [Adverse runs](../data/stress.json) · [Other controls](../data/controls.csv)

## A next experiment that could change the conclusion

Measure force, differential pressure and relative travel together in a guarded fixture, then test a fresh set of liners. Give preference to identifying whether a slack fold still connects to the base as time passes. In the independent timed-gap variant, the kitchen technique moves from 87 crossings to 112. That uncertainty is much larger than the change from numerical refinement. A household observer can log a visible fold and movement without inferring pressure from a glimpse of the rim.
