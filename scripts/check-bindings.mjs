import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const canonicalPath = resolve("src/bindings.ts");
const canonical = readFileSync(canonicalPath);
const temporaryDirectories = [];

function exportBindings() {
  const directory = mkdtempSync(join(tmpdir(), "dokinux-bindings-"));
  temporaryDirectories.push(directory);
  const result = execFileSync(
    "cargo",
    [
      "test",
      "--manifest-path",
      "src-tauri/Cargo.toml",
      "tests::export_bindings_to_requested_directory",
      "--",
      "--exact",
    ],
    {
      encoding: "utf8",
      env: { ...process.env, DOKINUX_BINDINGS_DIR: directory },
    },
  );
  if (!result.includes("1 passed")) {
    throw new Error("Bindings export test did not run exactly once");
  }
  return readFileSync(join(directory, "bindings.ts"));
}

try {
  const first = exportBindings();
  const second = exportBindings();

  if (!first.equals(second)) {
    throw new Error("Generated bindings changed between isolated exports");
  }
  if (!first.equals(canonical)) {
    throw new Error("src/bindings.ts is stale; run pnpm bindings:update");
  }

  process.stdout.write("Bindings are deterministic and match src/bindings.ts.\n");
} finally {
  for (const directory of temporaryDirectories) {
    rmSync(directory, { force: true, recursive: true });
  }
}
