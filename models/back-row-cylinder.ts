import { makeBaseBox, makeCylinder } from "replicad";
import type { Shape3D } from "replicad";

// All dimensions in millimeters (mm).
export const params = {
  width: 40, // X
  depth: 40, // Y
  height: 40, // Z
  boreDiameter: 37, // through-hole, open top and bottom
};

export default function build(): Shape3D {
  const p = params;

  // Centered on the origin in X/Y, spanning Z = [0, height].
  const block = makeBaseBox(p.width, p.depth, p.height);

  // Through-hole extends 1 mm past both the bottom and top faces so the
  // openings are cleanly cut (no coplanar-face artifacts).
  const bore = makeCylinder(p.boreDiameter / 2, p.height + 2, [0, 0, -1], [0, 0, 1]);

  return block.cut(bore);
}
