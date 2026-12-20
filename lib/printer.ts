import type { Shape3D } from "replicad";

/**
 * Bambu Lab A1 printer constants. All dimensions are in millimeters (mm).
 */
export const BAMBU_A1 = {
  name: "Bambu Lab A1",
  buildVolume: { x: 256, y: 256, z: 256 },
  nozzleDiameter: 0.4,
  layerHeight: 0.2,
  tolerances: { tight: 0.15, snug: 0.2, loose: 0.3 },
} as const;

export type ModelPart = { name: string; shape: Shape3D };
export type ModelOutput = Shape3D | ModelPart[];
