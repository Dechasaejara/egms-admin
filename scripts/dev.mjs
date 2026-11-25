import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const LOCK = path.join(ROOT, ".next", "dev", "lock");

function loadEnvFile(filename) {
  const filePath = path.join(ROOT, filename);
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvFile(".env");
loadEnvFile(".env.local");

/** Admin UI only — EGMS API is :3000, Keycloak is :8082 (see .env.local). */
const PORT = String(process.env.PORT ?? 5001);

function killPortWindows(port) {
  let output = "";
  try {
    output = execSync(`netstat -ano | findstr :${port}`, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      shell: true,
    });
  } catch {
    return;
  }

  const pids = new Set();
  for (const line of output.split(/\r?\n/)) {
    if (!/LISTENING/i.test(line)) continue;
    const pid = line.trim().split(/\s+/).at(-1);
    if (pid && /^\d+$/.test(pid) && pid !== "0") pids.add(pid);
  }

  for (const pid of pids) {
    try {
      execSync(`taskkill /PID ${pid} /F`, { stdio: "ignore", shell: true });
      console.log(`Stopped PID ${pid} on port ${port}`);
    } catch {
      /* process already exited */
    }
  }
}

function killPortUnix(port) {
  try {
    execSync(`lsof -ti tcp:${port} | xargs -r kill -9`, {
      stdio: "ignore",
      shell: true,
    });
    console.log(`Cleared port ${port}`);
  } catch {
    /* nothing listening */
  }
}

function clearDevLock() {
  try {
    if (fs.existsSync(LOCK)) {
      fs.unlinkSync(LOCK);
      console.log("Removed stale Next.js dev lock");
    }
  } catch {
    /* ignore */
  }
}

function useWebpackBundler() {
  if (process.argv.includes("--webpack")) return true;
  const raw = (
    process.env.EGMS_DEV_WEBPACK ??
    process.env.NEXT_DEV_WEBPACK ??
    ""
  ).trim();
  return raw === "1" || /^true$/i.test(raw);
}

function startDev() {
  const nextEntry = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  if (!fs.existsSync(nextEntry)) {
    console.error("Next.js is not installed. Run npm install first.");
    process.exit(1);
  }

  const webpack = useWebpackBundler();
  const bundler = webpack ? "webpack" : "turbopack (default)";
  console.log(
    `Starting dev server on http://localhost:${PORT} — bundler: ${bundler}`,
  );
  if (!webpack) {
    console.log(
      "Tip: if HMR loops with Turbopack FATAL errors, stop dev, delete .next, then run npm run dev:webpack",
    );
  }

  const args = ["dev", "-p", PORT];
  if (webpack) args.push("--webpack");

  const child = spawn(process.execPath, [nextEntry, ...args], {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env,
  });

  child.on("exit", (code, signal) => {
    if (signal) process.kill(process.pid, signal);
    process.exit(code ?? 0);
  });
}

if (process.platform === "win32") {
  killPortWindows(PORT);
} else {
  killPortUnix(PORT);
}

clearDevLock();
startDev();
