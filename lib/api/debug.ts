import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const DEBUG_DIR = join(process.cwd(), ".debug");

function canWriteDebug() {
  return process.env.NODE_ENV === "development";
}

export function stringifyJson(value: unknown, space?: number) {
  return JSON.stringify(
    value,
    (_key, item) => (typeof item === "bigint" ? item.toString() : item),
    space,
  );
}

async function writeJson(name: "payload" | "response", value: unknown) {
  if (!canWriteDebug()) return;
  let json: string;
  try {
    json = `${stringifyJson(value, 2)}\n`;
  } catch {
    return;
  }
  console.log(`[egms api ${name}]\n${json}`);
  try {
    await mkdir(DEBUG_DIR, { recursive: true });
    await writeFile(join(DEBUG_DIR, `${name}.json`), json, "utf8");
  } catch {
    return;
  }
}

export function writeDebugPayload(value: unknown) {
  return writeJson("payload", value);
}

export function writeDebugResponse(value: unknown) {
  return writeJson("response", value);
}
