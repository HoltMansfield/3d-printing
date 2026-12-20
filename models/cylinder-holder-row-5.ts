import { makeBaseBox, makeCylinder } from "replicad";
import type { Shape3D } from "replicad";

// All dimensions in millimeters (mm).
export const params = {
  count: 5,
  cellWidth: 39.75, // X per cell (total X = 198.75)
  depth: 39.75, // Y
  height: 110, // Z
  boreDiameter: 35,
  boreDepth: 105, // leaves a 5 mm solid bottom
};

export default function build(): Shape3D {
  const p = params;

  // One clean block centered on the origin in X/Y, spanning Z = [0, height] —
  // no internal coplanar seams between cells.
  const block = makeBaseBox(p.cellWidth * p.count, p.depth, p.height);

  // Each bore runs from Z = height - boreDepth up to 1 mm past the top face so
  // the openings are cleanly cut.
  let holder = block;
  for (let i = 0; i < p.count; i++) {
    const x = (i - (p.count - 1) / 2) * p.cellWidth;
    const bore = makeCylinder(
      p.boreDiameter / 2,
      p.boreDepth + 1,
      [x, 0, p.height - p.boreDepth],
      [0, 0, 1],
    );
    holder = holder.cut(bore);
  }

  return holder;
}
