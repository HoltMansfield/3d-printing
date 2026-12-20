import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import initOpenCascade from "replicad-opencascadejs";
import { setOC } from "replicad";

import { BAMBU_A1 } from "../lib/printer.js";
import type { ModelOutput, ModelPart } from "../lib/printer.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const modelsDir = path.join(projectRoot, "models");
const exportsDir = path.join(projectRoot, "exports");

interface ModelModule {
  default: () => ModelOutput | Promise<ModelOutput>;
}

async function listModels(): Promise<string[]> {
  try {
    return (await readdir(modelsDir))
      .filter((file) => file.endsWith(".ts"))
      .map((file) => file.replace(/\.ts$/, ""))
      .sort();
  } catch {
    return [];
  }
}

async function main(): Promise<void> {
  const startedAt = performance.now();
  const args = process.argv.slice(2);
  const exportStep = args.includes("--step");
  const modelArg = args.find((arg) => !arg.startsWith("--"));

  if (!modelArg) {
    const models = await listModels();
    console.error("Usage: pnpm build <model> [--step]");
    if (models.length > 0) {
      console.error("\nAvailable models:");
      for (const name of models) console.error(`  ${name}`);
    }
    process.exit(1);
  }

  const modelPath = path.resolve(
    projectRoot,
    modelArg.endsWith(".ts") || modelArg.includes("/")
      ? modelArg
      : path.join("models", `${modelArg}.ts`),
  );
  const modelName = path.basename(modelPath).replace(/\.ts$/, "");

  // Initialize the OpenCascade WASM kernel. The binary is resolved through the
  // package's export map and passed in directly so no path/URL guessing by the
  // Emscripten loader is needed.
  const require = createRequire(import.meta.url);
  const wasmPath = require.resolve("replicad-opencascadejs/wasm");
  const wasmBinary = new Uint8Array(await readFile(wasmPath));
  const oc = await initOpenCascade({ wasmBinary });
  setOC(oc);

  const model = (await import(pathToFileURL(modelPath).href)) as ModelModule;
  const output = await model.default();

  const parts: { filenameStem: string; shape: ModelPart["shape"] }[] = (
    Array.isArray(output) ? output : [{ name: "", shape: output }]
  ).map((part) => ({
    filenameStem: part.name ? `${modelName}-${part.name}` : modelName,
    shape: part.shape,
  }));

  await mkdir(exportsDir, { recursive: true });

  const limits = [BAMBU_A1.buildVolume.x, BAMBU_A1.buildVolume.y, BAMBU_A1.buildVolume.z];

  for (const part of parts) {
    const stlPath = path.join(exportsDir, `${part.filenameStem}.stl`);
    const stlBlob = part.shape.blobSTL({ binary: true, tolerance: 0.05, angularTolerance: 0.1 });
    const stlBuffer = Buffer.from(await stlBlob.arrayBuffer());
    await writeFile(stlPath, stlBuffer);

    const [min, max] = part.shape.boundingBox.bounds;
    const dims = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];

    console.log(`${path.relative(projectRoot, stlPath)} — ${(stlBuffer.length / 1024).toFixed(2)} KB`);
    console.log(`  bounding box: ${dims.map((d) => d.toFixed(2)).join(" × ")} mm`);
    if (dims.some((dim, i) => dim > limits[i])) {
      console.warn(
        `  WARNING: exceeds ${BAMBU_A1.name} build volume (${limits.join(" × ")} mm)`,
      );
    }

    if (exportStep) {
      const stepPath = path.join(exportsDir, `${part.filenameStem}.step`);
      const stepBlob = part.shape.blobSTEP();
      const stepBuffer = Buffer.from(await stepBlob.arrayBuffer());
      await writeFile(stepPath, stepBuffer);
      console.log(
        `${path.relative(projectRoot, stepPath)} — ${(stepBuffer.length / 1024).toFixed(2)} KB`,
      );
    }
  }

  console.log(`Done in ${((performance.now() - startedAt) / 1000).toFixed(2)}s`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
