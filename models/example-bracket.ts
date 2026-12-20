import { draw, makeCylinder, Sketch } from "replicad";
import type { Shape3D } from "replicad";

import { BAMBU_A1 } from "../lib/printer.js";

// All dimensions in millimeters (mm).
export const params = {
  width: 40, // horizontal leg length (X)
  depth: 40, // extrusion depth (Y)
  height: 40, // vertical leg height (Z)
  thickness: 5,
  gussetSize: 14, // diagonal reinforcement across the inner corner
  filletRadius: 4, // rounds where the gusset meets the legs
  outerFilletRadius: 2,
  holeDiameter: 4 + 2 * BAMBU_A1.tolerances.snug, // 4.4 mm — M4 clearance
  holeMargin: 12, // hole center distance from each leg's free end
  holeSpacing: 20, // distance between the two holes on a leg
};

export default function build(): Shape3D {
  const p = params;
  const holeRadius = p.holeDiameter / 2;

  // L cross-section drawn in the XZ plane, with a diagonal gusset instead of a
  // sharp inner corner.
  const profile = draw([0, 0])
    .hLineTo(p.width)
    .vLineTo(p.thickness)
    .hLineTo(p.thickness + p.gussetSize)
    .lineTo([p.thickness, p.thickness + p.gussetSize])
    .vLineTo(p.height)
    .hLineTo(0)
    .close()
    // Rounded inner gusset junctions.
    .fillet(p.filletRadius, (corners) =>
      corners.inList([
        [p.thickness + p.gussetSize, p.thickness],
        [p.thickness, p.thickness + p.gussetSize],
      ]),
    )
    // Fillets on the remaining convex outer corners.
    .fillet(p.outerFilletRadius, (corners) =>
      corners.inList([
        [0, 0],
        [p.width, 0],
        [p.width, p.thickness],
        [p.thickness, p.height],
        [0, p.height],
      ]),
    );

  const sketch = profile.sketchOnPlane("XZ");
  if (!(sketch instanceof Sketch)) {
    throw new Error("Expected a single closed sketch for the bracket profile");
  }

  let bracket = sketch.extrude(p.depth, { extrusionDirection: [0, 1, 0] });

  const holeDepth = p.thickness + 2;
  const holeY = [p.depth / 2 - p.holeSpacing / 2, p.depth / 2 + p.holeSpacing / 2];

  // Two M4 clearance holes through the horizontal leg (along Z).
  for (const y of holeY) {
    const hole = makeCylinder(holeRadius, holeDepth, [p.width - p.holeMargin, y, -1], [0, 0, 1]);
    bracket = bracket.cut(hole);
  }

  // Two M4 clearance holes through the vertical leg (along X).
  for (const y of holeY) {
    const hole = makeCylinder(holeRadius, holeDepth, [-1, y, p.height - p.holeMargin], [1, 0, 0]);
    bracket = bracket.cut(hole);
  }

  return bracket;
}
