import { makeBaseBox, makeCylinder } from "replicad";
import type { Shape3D } from "replicad";

// All dimensions in millimeters (mm).
export const params = {
  count: 5,
  cellWidth: 39.75, // X per cell (total X = 198.75)
  depth: 40, // Y
  height: 40, // Z
  boreDiameter: 37, // through-holes, open top and bottom
};

export default function build(): Shape3D {
  const p = params;

  // One clean block centered on the origin in X/Y, spanning Z = [0, height] —
  // no internal coplanar seams between cells.
  const block = makeBaseBox(p.cellWidth * p.count, p.depth, p.height);

  // Each through-hole extends 1 mm past both the bottom and top faces so the
  // openings are cleanly cut (no coplanar-face artifacts).
  let holder = block;
  for (let i = 0; i < p.count; i++) {
    const x = (i - (p.count - 1) / 2) * p.cellWidth;
    const bore = makeCylinder(p.boreDiameter / 2, p.height + 2, [x, 0, -1], [0, 0, 1]);
    holder = holder.cut(bore);
  }

  return holder;
}
