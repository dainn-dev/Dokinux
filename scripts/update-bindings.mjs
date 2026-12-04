import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const directory = mkdtempSync(join(tmpdir(), "dokinux-bindings-update-"));

try {
  execFileSync(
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
      stdio: "inherit",
      env: { ...process.env, DOKINUX_BINDINGS_DIR: directory },
    },
  );
  const generated = join(directory, "bindings.ts");
  readFileSync(generated);
  rmSync(resolve("src/bindings.ts"), { force: true });
  renameSync(generated, resolve("src/bindings.ts"));
  process.stdout.write("Updated src/bindings.ts.\n");
} finally {
  rmSync(directory, { force: true, recursive: true });
}
