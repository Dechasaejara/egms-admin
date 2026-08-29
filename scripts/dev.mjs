import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PORT = String(process.env.PORT ?? 3000);
const LOCK = path.join(ROOT, ".next", "dev", "lock");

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

function startDev() {
  const nextEntry = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  if (!fs.existsSync(nextEntry)) {
    console.error("Next.js is not installed. Run npm install first.");
    process.exit(1);
  }

  console.log(`Starting dev server on http://localhost:${PORT}`);

  const child = spawn(process.execPath, [nextEntry, "dev", "-p", PORT], {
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
