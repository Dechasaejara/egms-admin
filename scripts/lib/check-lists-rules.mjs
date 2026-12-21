/**
 * Pure list-protocol rules shared by scripts/check-lists.mjs and its unit tests.
 * Server-paged lists must not use client-side DataGrid search/filter chrome.
 */

const LIST_GRID_CLIENT_FEATURES = /(?<![A-Za-z0-9_])LIST_GRID_FEATURES\b/;
const SERVER_FEATURES = "SERVER_LIST_GRID_FEATURES";
const SOURCE_FILE = /\.(tsx|ts)$/;
const TEST_FILE = /(\.test\.|\.spec\.|\/__tests__\/)/;
const FILTERABLE_FILE = /^features\/.+\/[^/]*(ListGrid|ListPage|PageContent)\.tsx$/;
const SCANNED_PREFIXES = ["features/", "components/", "app/"];
const GRID_IMPLEMENTATION_PREFIX = "components/ui/data-grid/";

export function isClientModuleHead(text) {
  return /^\s*["']use client["'];?/m.test(text.slice(0, 400));
}

export function hasRuntimeLibApiImport(text) {
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("import ")) continue;
    if (!trimmed.includes('from "@/lib/api') && !trimmed.includes("from '@/lib/api")) {
      continue;
    }
    if (
      trimmed.includes('from "@/lib/api/types"') ||
      trimmed.includes("from '@/lib/api/types'")
    ) {
      continue;
    }
    if (trimmed.startsWith("import type ")) continue;
    return true;
  }
  return false;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

/** End index (exclusive) of a JSX opening tag starting at `start` (`<Name`). */
function findOpeningTagEnd(text, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    else if (ch === ">" && depth === 0 && text[i - 1] !== "=") return i + 1;
  }
  return -1;
}

/** Opening tags of capitalised JSX components, with their attribute text. */
export function extractJsxOpeningTags(text) {
  const tags = [];
  const open = /<([A-Z][A-Za-z0-9_.]*)(?=[\s/>])/g;
  let match;
  while ((match = open.exec(text))) {
    const end = findOpeningTagEnd(text, match.index);
    if (end === -1) continue;
    tags.push({
      name: match[1],
      text: text.slice(match.index, end),
      line: lineOf(text, match.index),
    });
    open.lastIndex = match.index + match[0].length;
  }
  return tags;
}

function attrExpression(tagText, name) {
  const start = tagText.search(new RegExp(`\\s${name}=\\{`));
  if (start === -1) return "";
  let depth = 0;
  const from = tagText.indexOf("{", start);
  for (let i = from; i < tagText.length; i += 1) {
    if (tagText[i] === "{") depth += 1;
    else if (tagText[i] === "}") {
      depth -= 1;
      if (depth === 0) return tagText.slice(from, i + 1);
    }
  }
  return tagText.slice(from);
}

function isConditionalOff(expression) {
  return /\?[^:]*:\s*undefined|\?\s*undefined\s*:/.test(expression);
}

function usesClientListFeatures(expression) {
  return LIST_GRID_CLIENT_FEATURES.test(expression);
}

function isScanned(file) {
  return (
    SOURCE_FILE.test(file) &&
    !TEST_FILE.test(file) &&
    !file.startsWith(GRID_IMPLEMENTATION_PREFIX) &&
    SCANNED_PREFIXES.some((prefix) => file.startsWith(prefix))
  );
}

/**
 * Server-paged DataGrid usage (E: grid chrome must stay server-driven).
 * Returns error strings that include the file path.
 */
export function checkServerGridUsage(file, text) {
  if (!isScanned(file)) return [];
  const errors = [];
  let tagLevelSeen = false;

  for (const tag of extractJsxOpeningTags(text)) {
    const hasServerPagination = /\sserverPagination=/.test(tag.text);
    const hasSearchValues = /\ssearchValues=/.test(tag.text);
    if (!hasServerPagination && !hasSearchValues) continue;
    tagLevelSeen = true;

    const features = attrExpression(tag.text, "features");
    const searchValues = attrExpression(tag.text, "searchValues");
    const conditionalSearch = isConditionalOff(searchValues);
    const conditionalFeatures =
      features.includes(SERVER_FEATURES) && usesClientListFeatures(features);
    const where = `${file}:${tag.line}`;

    if (hasServerPagination && usesClientListFeatures(features) && !conditionalFeatures) {
      errors.push(
        `${where}: <${tag.name}> has serverPagination but uses LIST_GRID_FEATURES — use SERVER_LIST_GRID_FEATURES (A)`,
      );
    }
    if (
      hasSearchValues &&
      features.includes(SERVER_FEATURES) &&
      !conditionalFeatures &&
      !conditionalSearch
    ) {
      errors.push(
        `${where}: <${tag.name}> passes searchValues with SERVER_LIST_GRID_FEATURES — dead client search; remove searchValues (B)`,
      );
    }
    if (hasSearchValues && hasServerPagination && !conditionalSearch) {
      errors.push(
        `${where}: <${tag.name}> passes searchValues with serverPagination — client search on a server page; use ServerListToolbar (C)`,
      );
    }
  }

  const alreadyFlaggedA = errors.some((message) => message.endsWith("(A)"));
  if (
    !alreadyFlaggedA &&
    !tagLevelSeen &&
    /serverPagination/.test(text) &&
    !text.includes(SERVER_FEATURES) &&
    /features=\{\{?\s*(\.\.\.\s*)?LIST_GRID_FEATURES\b/.test(text)
  ) {
    errors.push(
      `${file}: file has serverPagination and LIST_GRID_FEATURES without SERVER_LIST_GRID_FEATURES (A)`,
    );
  }

  return errors;
}

/** E: column `filterable: true` on server-driven list grids. */
export function checkServerGridFilterable(file, text) {
  if (!FILTERABLE_FILE.test(file) || TEST_FILE.test(file)) return [];
  const serverDriven =
    text.includes(SERVER_FEATURES) || /\sserverPagination=/.test(text);
  if (!serverDriven) return [];
  const errors = [];
  const filterable = /\bfilterable:\s*true\b/g;
  let match;
  while ((match = filterable.exec(text))) {
    errors.push(
      `${file}:${lineOf(text, match.index)}: column filterable: true on a server-driven list — filter via ServerListToolbar facets (E)`,
    );
  }
  return errors;
}

/** Primary `app/(app)/**\/page.tsx` list protocol (DEV §4). */
export function checkListPage(file, text) {
  if (!/^app\/\(app\)\/.+\/page\.tsx$/.test(file)) return [];
  const errors = [];

  if (text.includes("ServerListToolbar") && !text.includes(SERVER_FEATURES)) {
    errors.push(`${file}: ServerListToolbar requires SERVER_LIST_GRID_FEATURES (DEV §4)`);
  }
  if (text.includes(SERVER_FEATURES)) {
    if (!text.includes("ServerListToolbar") && !text.includes("PageFailure")) {
      errors.push(
        `${file}: SERVER_LIST_GRID_FEATURES list should use ServerListToolbar + PageFailure`,
      );
    }
  }
  if (text.includes("DataGrid") && text.includes("serverPagination")) {
    if (!text.includes(SERVER_FEATURES) && !text.includes("ServerListToolbar")) {
      errors.push(
        `${file}: server-paged list missing list protocol (§4) — migrate or exempt in check-lists`,
      );
    }
  }
  if (/\.catch\s*\(\s*\(\)\s*=>\s*\[\]/.test(text)) {
    errors.push(`${file}: .catch(() => []) on primary data is forbidden (N10, E1)`);
  }
  return errors;
}

export function checkClientApiImport(file, text) {
  if (!(file.startsWith("app/") || file.startsWith("components/"))) return [];
  if (isClientModuleHead(text) && hasRuntimeLibApiImport(text)) {
    return [`${file}: client module must not import runtime @/lib/api (N3)`];
  }
  return [];
}

/** All rules for one source file (`file` is repo-relative, forward slashes). */
export function checkListSource(file, text) {
  return [
    ...checkListPage(file, text),
    ...checkClientApiImport(file, text),
    ...checkServerGridUsage(file, text),
    ...checkServerGridFilterable(file, text),
  ];
}
