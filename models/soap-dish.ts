import { draw, drawRoundedRectangle, makeCylinder, Sketch } from "replicad";
import type { Shape3D, SketchInterface, Sketches } from "replicad";

// All dimensions in millimeters (mm).
export const params = {
  length: 115, // X — fits a standard bar of soap comfortably
  width: 80, // Y
  height: 18, // Z
  cornerRadius: 12,
  wallThickness: 3.5,
  floorThickness: 5,
  rimFillet: 1.5, // rounds top outer & inner rim edges (2 * 1.5 < 3.5)
  holeColumns: 5,
  holeRows: 3,
  holeSpacingX: 18, // centers at -36, -18, 0, +18, +36
  holeSpacingY: 20, // centers at -20, 0, +20
  holeDiameter: 6.5, // generous drain holes that resist clogging
  ribWidth: 3.5,
  ribHeight: 4, // raises soap above the floor (Z = 5..9)
  ribLength: 64, // centered in Y (-32..+32), clear of inner walls
  ribTopFillet: 1.5,
  channelBottomWidth: 7, // underside drainage channels aligned under hole columns
  channelHeight: 2.5, // 45° walls -> 2 mm flat top bridge, 100% support-free
};

function expectSingleSketch(sketch: SketchInterface | Sketches): Sketch {
  if (!(sketch instanceof Sketch)) {
    throw new Error("Expected a single closed sketch");
  }
  return sketch;
}

export default function build(): Shape3D {
  const p = params;

  // Outer tray, Z = [0, height], centered in X/Y.
  const outer = expectSingleSketch(
    drawRoundedRectangle(p.length, p.width, p.cornerRadius).sketchOnPlane("XY"),
  ).extrude(p.height);

  // Inner cavity leaves a solid floor of `floorThickness`.
  const cavity = expectSingleSketch(
    drawRoundedRectangle(
      p.length - 2 * p.wallThickness,
      p.width - 2 * p.wallThickness,
      p.cornerRadius - p.wallThickness,
    ).sketchOnPlane("XY", p.floorThickness),
  ).extrude(p.height - p.floorThickness + 1);

  let dish = outer.cut(cavity);

  // Round the top rim edges (outer and inner) lying in the Z = height plane.
  dish = dish.fillet(p.rimFillet, (e) => e.inPlane("XY", p.height));

  // Raised soap-support ribs framing and interleaving the hole columns. The
  // "XZ" plane maps drawing-y to world +Z; its normal is -Y, so a numeric
  // origin of ribLength/2 places the sketch plane at Y = -ribLength/2 and the
  // extrusion along +Y lands the ribs centered on Y = [-32, +32]. Each rib
  // overlaps 0.5 mm into the floor so the fuse is cleanly watertight.
  const halfRibW = p.ribWidth / 2;
  const ribBaseZ = p.floorThickness - 0.5;
  const ribTopZ = p.floorThickness + p.ribHeight;
  for (let i = 0; i <= p.holeColumns; i++) {
    const rx = (i - p.holeColumns / 2) * p.holeSpacingX;
    const ribProfile = draw([rx - halfRibW, ribBaseZ])
      .hLineTo(rx + halfRibW)
      .vLineTo(ribTopZ)
      .hLineTo(rx - halfRibW)
      .close()
      .fillet(p.ribTopFillet, (corners) =>
        corners.inList([
          [rx - halfRibW, ribTopZ],
          [rx + halfRibW, ribTopZ],
        ]),
      );
    const rib = expectSingleSketch(ribProfile.sketchOnPlane("XZ", p.ribLength / 2)).extrude(
      p.ribLength,
      { extrusionDirection: [0, 1, 0] },
    );
    dish = dish.fuse(rib);
  }

  // Underside drainage channels under each hole column. The trapezoid has a
  // channelBottomWidth base at the bottom face and 45° sloped walls up to a
  // 2 mm flat top — fully printable without supports.
  const halfCh = p.channelBottomWidth / 2;
  const topHalf = halfCh - p.channelHeight;
  for (let c = 0; c < p.holeColumns; c++) {
    const cx = (c - (p.holeColumns - 1) / 2) * p.holeSpacingX;
    const channelProfile = draw([cx - halfCh, -1])
      .hLineTo(cx + halfCh)
      .vLineTo(0)
      .lineTo([cx + topHalf, p.channelHeight])
      .lineTo([cx - topHalf, p.channelHeight])
      .lineTo([cx - halfCh, 0])
      .close();
    const channel = expectSingleSketch(
      channelProfile.sketchOnPlane("XZ", p.width / 2 + 1),
    ).extrude(p.width + 2, { extrusionDirection: [0, 1, 0] });
    dish = dish.cut(channel);
  }

  // Drain holes punched through the floor, centered over the channels.
  for (let c = 0; c < p.holeColumns; c++) {
    const x = (c - (p.holeColumns - 1) / 2) * p.holeSpacingX;
    for (let r = 0; r < p.holeRows; r++) {
      const y = (r - (p.holeRows - 1) / 2) * p.holeSpacingY;
      const hole = makeCylinder(p.holeDiameter / 2, p.floorThickness + 2, [x, y, -1], [0, 0, 1]);
      dish = dish.cut(hole);
    }
  }

  return dish;
}
