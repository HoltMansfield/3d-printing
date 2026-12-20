# 3D Printing — replicad STL generator

Parametric CAD models compiled to `.stl` for a **Bambu Lab A1** printer
(256 × 256 × 256 mm build volume, 0.4 mm nozzle).

## Conventions

- **All model dimensions are in millimeters (mm).**
- Shared printer constants and fit tolerances live in `lib/printer.ts`
  (`BAMBU_A1.tolerances`: `tight` 0.15, `snug` 0.2, `loose` 0.3 mm).
- Models live in `models/<name>.ts` and must default-export a `build()`
  function returning `Shape3D` or `ModelPart[]` (`{ name, shape }[]` for
  multi-part exports). A `params` export is encouraged for tunable dimensions.
- Exported files are written to `exports/` (gitignored).

## Commands

- `pnpm build <model>` — export `models/<model>.ts` to `exports/<model>.stl`
- `pnpm build <model> --step` — also write a `.step` file
- `pnpm typecheck` — strict `tsc --noEmit`

## Stack

TypeScript + [replicad](https://replicad.xyz) on the
`replicad-opencascadejs` WASM kernel, run via `tsx` (Node 24).
`scripts/build.ts` initializes the kernel, imports the model, and exports
binary STL (`tolerance: 0.05`, `angularTolerance: 0.1`), printing each part's
bounding box and warning when it exceeds the A1 build volume.
