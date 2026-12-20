import { makeBaseBox, makeCylinder } from "replicad";
import type { Shape3D } from "replicad";

// All dimensions in millimeters (mm).
export const params = {
  width: 39.75, // X
  depth: 39.75, // Y
  height: 110, // Z
  boreDiameter: 35,
  boreDepth: 105, // leaves a 5 mm solid bottom
};

export default function build(): Shape3D {
  const p = params;

  // Centered on the origin in X/Y, spanning Z = [0, height].
  const block = makeBaseBox(p.width, p.depth, p.height);

  // Bore runs from Z = height - boreDepth up to 1 mm past the top face so the
  // opening is cleanly cut (no coplanar-face artifacts).
  const bore = makeCylinder(
    p.boreDiameter / 2,
    p.boreDepth + 1,
    [0, 0, p.height - p.boreDepth],
    [0, 0, 1],
  );

  return block.cut(bore);
}
