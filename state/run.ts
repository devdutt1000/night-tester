import { spawn, spawnSync } from "node:child_process";

export interface RunResult { code: number; out: string; stdout: string; timedOut: boolean }

// Vitest loads twice (and finds no suite) if the drive letter is lowercase, e.g. "d:\\" from VS Code
const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase());

/** Run a command, capture stdout+stderr, kill the whole tree after timeoutMs. Never throws. */
export function run(cmd: string, args: string[], timeoutMs: number, shell = process.platform === "win32"): Promise<RunResult> {
  return new Promise((resolve) => {
    // shell only so npx.cmd resolves on Windows; never pass free text through it
    const child = spawn(cmd, args, { shell, cwd, windowsHide: true });
    let out = "";
    let stdout = "";
    let timedOut = false;
    child.stdout.on("data", (d) => { out += d; stdout += d; });
    child.stderr.on("data", (d) => (out += d));
    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === "win32" && child.pid) {
        const sysRoot = process.env.SystemRoot || "C:\\Windows";
        const taskkillPath = sysRoot + "\\System32\\taskkill.exe";
        spawnSync(taskkillPath, ["/pid", String(child.pid), "/T", "/F"]);
      }
      else child.kill("SIGKILL");
    }, timeoutMs);
    child.on("error", (e) => { out += String(e); });
    child.on("close", (code) => { clearTimeout(timer); resolve({ code: code ?? 1, out, stdout, timedOut }); });
  });
}
