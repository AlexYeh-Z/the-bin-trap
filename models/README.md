# Channel specimens

These four binary STL files are dimension studies for a controlled comparison. Coordinates are in millimetres. The mesh contains the hollow strip only. There is no bin, clip, safety enclosure, sealing specification or fabrication instruction.

| Matched pair | Count | Inside per path | Outer envelope | Length |
| --- | ---: | ---: | ---: | ---: |
| Round [open](round-open.stl) / [sealed](round-sealed.stl) | 1 | 30 × 8 | 34 × 12 | 248 |
| Kitchen [open](kitchen-open.stl) / [sealed](kitchen-sealed.stl) | 2 | 30 × 8 | 34 × 12 | 448 |

![In the sealed control the internal plug interrupts through-flow without changing the external contact surface.](../figures/design.svg)

The passage runs along z. Each sealed specimen adds an internal plug from z = 4 to 6 mm. The outer corners have a nominal radius of 3 mm and the end lips turn through a 0.7 mm round. The kitchen pair uses two separate specimens placed 223 mm apart centre to centre, as if against opposite walls 235 mm apart. Round coordinates use the local centre of a single specimen. Curvature fit to a real round wall is outside this model.

The model budgets the whole bounding rectangle, 408 mm² per strip. The pressure solver uses the clear 240 mm² passage before applying losses and blockage. The plug adds 480 mm³ of solid per path. A matched physical test would need to control mass, centre of gravity, position, end clearance, bag contact and actual leakage independently. Comparing a blocked and open profile estimates the contribution of through-flow. Comparing the open profile and smooth wall includes the potential cost of contact.

Regenerate with `node tools/ducts.js`. The audit checks matched bounds, volume change, non-degenerate faces, orientation and opposite edge pairs. These files are for inspection in a viewer. Leave actual bins intact and use the [clean trial](../docs/PROTOCOL.md) for technique.
