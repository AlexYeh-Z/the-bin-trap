# The Bin Trap

### Why the bin comes with the bag

*Two bins. One short lift. An unwanted passenger.*

[Download the offline lab](https://github.com/AlexYeh-Z/the-bin-trap/releases/download/v1.0.0/index.html) · [Illustrated guide and fillable worksheet](output/pdf/the-bin-trap.pdf) · [中文摘要](docs/zh-CN.md) · [Reproduce the study](docs/REPRODUCE.md)

| [Part I · Change the pull](#part-i-change-the-pull) | [Part II · Change the wall](#part-ii-change-the-wall) |
| :---: | :---: |
| [![Small round bin. Slowing a broad pull keeps the reaction below the dotted weight line in this example.](media/round-action.webp)](media/round-action.webp) | [![Kitchen bin. Two channels admit air beneath a rising liner. The direct pull reaches the lift threshold first.](media/kitchen-duct.webp)](media/kitchen-duct.webp) |
| Round · [Kitchen example](media/kitchen-action.webp) | Kitchen · [Round example](media/round-duct.webp) |

**Try this first.** Free the entire cuff, including any corners or clips. With a light, clean load, draw a slack fold inward at the top to give air a way in. Gather the film broadly before lifting slowly. Keep hands and tools out of the gap. Stop at resistance, bin movement, slipping or damage.

**The surprise.** Holding a gap open by pinching just one edge can make a pull feel easier while putting more force through each millimetre of film. Giving the air room and giving the film room are two different jobs.

This is a **numerical study** with a [clean field test](docs/PROTOCOL.md). No household results have been collected. Each animation compares the **same distance**, in millimetres, at variable playback speed. The dotted line is the weight of the empty bin. Once the curve meets it, a free bin can move. The rest of the curve asks what a stationary shell would require.

## The short answer

Compare each technique, design and combination with a direct, broad pull on the same smooth wall. Every row uses **512 synthetic cases per shape** kept out of selection.

| Bin and change | Mean peak hand pull | Reached lift-off | Mean peak load on film |
| --- | ---: | ---: | ---: |
| Round · direct | 12.23 N | 324 / 512 | 0.089 N/mm |
| Round · slower start | 8.99 N | 143 / 512 | 0.065 N/mm |
| Round · one channel | 9.87 N | 219 / 512 | 0.072 N/mm |
| Round · both | 8.70 N | 117 / 512 | 0.063 N/mm |
| Kitchen · direct | 27.05 N | 292 / 512 | 0.138 N/mm |
| Kitchen · admit air, gather and slow down | 18.78 N | 87 / 512 | 0.098 N/mm |
| Kitchen · two channels | 20.94 N | 139 / 512 | 0.107 N/mm |
| Kitchen · both | 18.31 N | 78 / 512 | 0.096 N/mm |

Pull and film columns average the peaks over a prescribed start with the shell held stationary in the calculation. Lift-off counts threshold crossings. These counts describe the chosen input ranges. They cannot tell you the odds for your bin. **Film load is a proxy.** The field sheet records actual marks, holes, tears and slips separately.

[All five comparisons, including the sealed control](figures/outcomes.svg) · [Rows](data/holdout.csv) · [Exceptions](data/holdout-exceptions.csv) · [What changes the answer](docs/FINDINGS.md)

## Why does it follow?

A close-fitting liner moving up creates space below it. If air cannot get in fast enough, the pressure drops. Air pressure on the other side of the film, wall drag and a caught fold can all resist motion. The hand also carries the loaded bag.

![Two direct pulls. The solid bin reaction meets the dotted shell weight well below the total hand force.](figures/forces.svg)

A 550 g shell weighs about **5.39 N**. Across an effective area of **0.0257 m²**, a pressure difference of only **210 Pa** could balance it even without friction. In the model, the first resistance can also come entirely from contact. Take air resistance away and **90 round** and **57 kitchen** cases still reach lift-off.

| What you notice | What to check first | What would help distinguish it |
| --- | --- | --- |
| Catches immediately | A trapped cuff, retainer or tight fit | Release every edge before any comparison |
| Starts moving, then resists | The air path may be closing | Compare gentler starts with the same load and grip |
| Feels easier but the film stretches | Too few folds may carry the load | Regather broadly and inspect a fresh bag |
| The shell starts to move | The free-bin comparison has ended | Record movement and stop |

These are clues. Timing alone cannot identify the cause. [Model, assumptions and units](docs/METHODS.md) · [Sources and evidence gaps](docs/SOURCES.md)

## Part I. Change the pull

![Release the whole rim, draw one slack edge inward, then gather broadly and start gently.](figures/mechanism.svg)

We screened three ways of holding the top at four peak speeds. The screen gave equal weight to hand effort, keeping the shell down and force per width. It also limited the time spent getting started.

- **Small round bin.** A broad grip with a slower start won the screen. The model covers the first 90 mm in 3.60 s.
- **Kitchen rectangle.** Opening one edge, gathering broadly and slowing down won. The model covers the first 140 mm in 5.11 s including preparation.

The time budget matters. Give both shapes four extra seconds and both favour admitting air, gathering broadly and lifting more slowly. Use these actions as hypotheses to compare. The speeds are simulation settings.

### Can a lighter pull be harder on the bag?

![Kitchen case 178. The force falls by 6.0 percent but the width sharing it falls by 12.4 percent, so load per width rises 7.2 percent.](figures/film.svg)

If pull drops by 10%, at least 90% of the original effective width must still share the load to keep mean force per width from rising. A fistful of loose folds may carry very little.

In **45** kitchen cases, the selected technique lowered hand force while increasing load per width. In **two**, the pull dropped by more than 0.2 N and the line load rose by more than 5%. Those margins describe the size of a change. They say nothing about damage limits. Open the [offline lab](https://github.com/AlexYeh-Z/the-bin-trap/releases/download/v1.0.0/index.html), choose Kitchen and replay the first counterexample, **case 178**. Change *Regathered width* to 100% and see which outcome changes.

## Part II. Change the wall

![An open and a sealed passage. The external shape facing the liner stays the same.](figures/design.svg)

A [commercial vented bin](https://www.rubbermaidcommercial.com/utility-refuse/brute-containers/brute-vented-containers/32-gallon/?sku=FG263200DGRN) offers a useful lead. To see what a vent contributes, ask two questions.

1. **Open versus sealed.** Give the same profile a clear passage or an internal plug. At equal mass and contact, opening the passage reduces mean peak demand by 2.57 N in the round bin and 6.62 N in the kitchen bin. In this model, an added parallel air path can only help at fixed contact.
2. **Open versus smooth.** Include the change in wall contact. In **68 round** and **61 kitchen** cases, the profile now increases hand force. The strip may add drag just where the bag first breaks free.

The selected geometry uses a 30 × 8 mm interior passage, one in the round bin or two on opposite kitchen walls. These are [digital specimens](models/README.md). Leave household bins intact.

![Where the channel helps or hurts as existing air access and contact change.](figures/map.svg)

**Does combining the changes always help?** Adding the selected channels to the selected technique saves only another 0.29 N or 0.47 N on average. It raises the peak in 230 round and 236 kitchen cases. Look for a contact problem before adding a part.

## Run a clean comparison

Use fresh matching liners and a small, soft, dry load. Never use actual waste or pull to failure. A scale is optional. Alternate the order of A and B and keep every start, including stops.

![Twelve synthetic starts, two stops, four complete pairs with force readings.](figures/field.svg)

- [Print or fill page 7](output/pdf/the-bin-trap.pdf) · [Instructions and codes](docs/PROTOCOL.md) · [Blank CSV](examples/blank.csv)
- [Synthetic scale log](examples/synthetic.csv) · [Example without a scale](examples/observer.csv)
- Open the CSV in the offline reader’s field test or use the command line. A stopped trial counts toward movement and damage. It never supplies a completed peak.

## Inspect the calculation

Download **index.html** and open it locally. Both languages, every holdout input, both sections, the force traces and the log reader are in the file. The controls work offline. The study links open GitHub.

```sh
npm test
npm run verify
npm run example
python3 audit/review.py
python3 audit/flow.py --verify
```

The core study and tests need Node.js 20 or newer and no package installation. The last command needs a C++17 compiler. An independent solver conserves air by bisection and checks flexible film, different leak behaviour and a time-dependent gap. [Audit](docs/FLOW.md) · [Data dictionary](docs/DATA.md) · [Build movies, PDF and models](docs/REPRODUCE.md)

## 中文摘要

**先松整圈，再拢宽慢提。** 用少量干净软布做对照时，可以先把一侧松弛袋膜轻拢向内，给空气留路，再把袋口拢宽。不要捏着一个角硬拉。遇阻、桶动、滑脱或袋子受损就停。

小圆桶和厨房长方桶各做了 512 组留出模拟，分别比较提法和通气结构。手上省力，袋膜局部可能更吃力。通气道也可能增加贴壁阻力。这里没有家庭实测数据，不能推算破袋概率。[完整中文说明](docs/zh-CN.md) · [下载双语交互页](https://github.com/AlexYeh-Z/the-bin-trap/releases/download/v1.0.0/index.html)

## About

Inspired by the everyday research format of [Poseidon’s Kiss](https://github.com/noclipepe/poseidons-kiss). Other studies in this series include [Cold Water Sandwich](https://github.com/AlexYeh-Z/cold-water-sandwich), [Poseidon’s Revenge](https://github.com/AlexYeh-Z/poseidons-revenge) and [The Last Rain](https://github.com/AlexYeh-Z/the-last-rain).

[Contribute a measurement](CONTRIBUTING.md) · [Cite](CITATION.cff) · [MIT](LICENSE) · [Source Serif 4 license](site/OFL.txt)
