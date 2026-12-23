import type { AdminDashboard } from "@/lib/api/types";
import { statusKey, titleCase } from "@/lib/format";

export type DashboardMetric = {
  id: string;
  key: string;
  value: number;
  href?: string;
  icon: string;
  queue: boolean;
};

export type DashboardSeries = {
  id: string;
  key: string;
  items: { name: string; value: number }[];
  /** Optional label from the dashboard payload (`title`, `label`, or `name`). */
  backendLabel?: string;
};

export type DashboardHealthItem = {
  name: string;
  status: string;
};

export type DashboardModel = {
  generatedAt?: string;
  healthStatus?: string;
  healthItems: DashboardHealthItem[];
  metrics: DashboardMetric[];
  series: DashboardSeries[];
};

const SKIP = new Set([
  "correlationid",
  "success",
  "message",
  "path",
  "error",
  "errors",
  "traceid",
  "requestid",
]);

const DATE_KEYS = new Set([
  "generatedat",
  "asof",
  "timestamp",
  "updatedat",
  "createdat",
  "checkedat",
]);

const HEALTH_KEYS = new Set(["health", "systemhealth", "gateway", "ops"]);

const TAX_KEY = /tax|investigation/i;

const STATUS_NAME =
  /^(status|label|name|code|key|channel|type|group|category)$/i;
const VALUE_NAME = /^(count|value|total|quantity|qty|n|amount)$/i;

const KNOWN_STATUSES = new Set([
  "ACTIVE",
  "INACTIVE",
  "APPROVED",
  "REJECTED",
  "PENDING",
  "SUBMITTED",
  "DRAFT",
  "SUSPENDED",
  "CLOSED",
  "ISSUED",
  "EXPIRED",
  "CANCELLED",
  "CANCELED",
  "VERIFIED",
  "FAILED",
  "OK",
  "UP",
  "DOWN",
  "DEGRADED",
  "UNKNOWN",
  "ENABLED",
  "DISABLED",
  "ROLLOUT",
]);

type RouteHint = {
  test: RegExp;
  href: string;
  icon: string;
};

const ROUTES: RouteHint[] = [
  { test: /stamp.?order/i, href: "/stamps/orders", icon: "stamp" },
  { test: /uid.?polic/i, href: "/uid-policies", icon: "uid" },
  { test: /organi[sz]ation|\borgs?\b/i, href: "/organizations", icon: "org" },
  { test: /facilit/i, href: "/facilities", icon: "facility" },
  { test: /product|catalog/i, href: "/catalog", icon: "product" },
  { test: /license/i, href: "/licenses", icon: "license" },
  { test: /stamp|inventory|exception|return/i, href: "/inventory", icon: "inventory" },
  { test: /session/i, href: "/users", icon: "users" },
  { test: /user|member|account/i, href: "/users", icon: "users" },
  { test: /verif|scan|suspicious/i, href: "/audit", icon: "audit" },
  { test: /audit|event/i, href: "/audit", icon: "audit" },
  { test: /job|schedule/i, href: "/jobs", icon: "report" },
  { test: /role|permission/i, href: "/roles", icon: "users" },
  { test: /flag/i, href: "/feature-flags", icon: "uid" },
  { test: /config/i, href: "/system-config", icon: "settings" },
  { test: /provider|external/i, href: "/providers", icon: "ref" },
  { test: /workflow/i, href: "/workflows", icon: "line" },
  { test: /template|notif/i, href: "/templates", icon: "ref" },
];

function compactKey(key: string) {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function isSkipped(key: string) {
  return SKIP.has(compactKey(key)) || TAX_KEY.test(key);
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function countEntries(value: Record<string, unknown>) {
  const items: { name: string; value: number }[] = [];
  for (const [name, raw] of Object.entries(value)) {
    if (isSkipped(name)) continue;
    const number = asNumber(raw);
    if (number === null) return null;
    items.push({ name, value: number });
  }
  return items.length ? items : null;
}

function seriesFromArray(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) return null;
  const items: { name: string; value: number }[] = [];
  for (const row of value) {
    if (!isRecord(row)) return null;
    const nameEntry = Object.entries(row).find(([key]) => STATUS_NAME.test(key));
    const valueEntry = Object.entries(row).find(([key]) => VALUE_NAME.test(key));
    const name = nameEntry?.[1];
    const number = asNumber(valueEntry?.[1]);
    if (typeof name !== "string" || number === null) return null;
    items.push({ name, value: number });
  }
  return items;
}

function looksLikeStatusMap(items: { name: string; value: number }[]) {
  if (items.length < 2) return false;
  const statusLike = items.filter((item) => {
    const key = statusKey(item.name);
    return KNOWN_STATUSES.has(key) || /^[A-Z][A-Z0-9_]+$/.test(item.name);
  }).length;
  return statusLike / items.length >= 0.5;
}

function routeFor(key: string, path = ""): Pick<DashboardMetric, "href" | "icon"> {
  const haystack = `${path} ${key}`.trim();
  const match = ROUTES.find((route) => route.test.test(haystack));
  return { href: match?.href, icon: match?.icon ?? "overview" };
}

function isQueueKey(key: string) {
  return /pending|kyc|exception|review|submitted|queue|inbox|return/i.test(key);
}

function healthItemsFrom(value: unknown): DashboardHealthItem[] {
  if (!isRecord(value)) return [];
  const items: DashboardHealthItem[] = [];
  for (const [name, raw] of Object.entries(value)) {
    if (isSkipped(name) || compactKey(name) === "status") continue;
    if (typeof raw === "string") {
      items.push({ name, status: raw });
      continue;
    }
    if (isRecord(raw) && typeof raw.status === "string") {
      items.push({ name, status: raw.status });
    }
  }
  return items;
}

function unwrap(payload: AdminDashboard): Record<string, unknown> {
  if (
    isRecord(payload) &&
    isRecord(payload.data) &&
    Object.keys(payload).every((key) =>
      ["data", "success", "correlationId", "timestamp", "generatedAt", "asOf"].includes(
        key,
      ),
    )
  ) {
    return payload.data;
  }
  return payload;
}

export function normalizeAdminDashboard(payload: AdminDashboard): DashboardModel {
  const root = unwrap(payload);
  if (!isRecord(root)) {
    return { healthItems: [], metrics: [], series: [] };
  }
  const metrics: DashboardMetric[] = [];
  const series: DashboardSeries[] = [];
  let generatedAt: string | undefined;
  let healthStatus: string | undefined;
  const healthItems: DashboardHealthItem[] = [];
  const seenMetrics = new Set<string>();
  const seenSeries = new Set<string>();

  function addMetric(key: string, value: number, path: string) {
    const id = path || key;
    if (seenMetrics.has(id)) return;
    seenMetrics.add(id);
    const route = routeFor(key, path);
    metrics.push({
      id,
      key,
      value,
      href: route.href,
      icon: route.icon,
      queue: isQueueKey(path || key),
    });
  }

  function readBackendSeriesLabel(value: Record<string, unknown>) {
    for (const name of ["title", "label", "displayName"]) {
      const raw = value[name];
      if (typeof raw === "string" && raw.trim()) {
        const trimmed = raw.trim();
        if (!asNumber(trimmed)) return trimmed;
      }
    }
    return undefined;
  }

  function addSeries(
    key: string,
    items: { name: string; value: number }[],
    path: string,
    backendLabel?: string,
  ) {
    const id = path || key;
    if (seenSeries.has(id) || items.length === 0) return;
    seenSeries.add(id);
    series.push({ id, key, items, backendLabel });
  }

  function visit(value: unknown, key: string, path: string, depth: number) {
    if (value == null || depth > 4 || isSkipped(key)) return;

    if (typeof value === "string" && DATE_KEYS.has(compactKey(key))) {
      generatedAt ??= value;
      return;
    }

    const number = asNumber(value);
    if (number !== null) {
      if (!DATE_KEYS.has(compactKey(key)) && compactKey(key) !== "status") {
        addMetric(key, number, path);
      }
      return;
    }

    const rows = seriesFromArray(value);
    if (rows) {
      addSeries(path === "" ? "status" : key, rows, path || "status");
      return;
    }

    if (!isRecord(value)) return;

    if (typeof value.status === "string" && (HEALTH_KEYS.has(compactKey(key)) || depth === 0)) {
      healthStatus ??= value.status;
      healthItems.push(...healthItemsFrom(value));
    } else if (HEALTH_KEYS.has(compactKey(key))) {
      healthItems.push(...healthItemsFrom(value));
      if (typeof value.status === "string") healthStatus ??= value.status;
    }

    const counts = countEntries(value);
    if (counts) {
      const seriesLabel = readBackendSeriesLabel(value);
      if (looksLikeStatusMap(counts) || /bystatus|status|breakdown|mix/i.test(key)) {
        addSeries(key, counts, path, seriesLabel);
        return;
      }
      if (counts.length >= 2 && /count|total|queue|metric|summary|kpi/i.test(key)) {
        for (const item of counts) addMetric(item.name, item.value, `${path}.${item.name}`);
        addSeries(key, counts, path, seriesLabel);
        return;
      }
      if (counts.length >= 2 && depth <= 1) {
        for (const item of counts) addMetric(item.name, item.value, `${path}.${item.name}`);
        addSeries(key, counts, path, seriesLabel);
        return;
      }
      if (counts.length === 1) {
        addMetric(counts[0].name === key ? key : counts[0].name, counts[0].value, path);
        return;
      }
    }

    for (const [childKey, child] of Object.entries(value)) {
      const childPath = path ? `${path}.${childKey}` : childKey;
      if (HEALTH_KEYS.has(compactKey(key)) && compactKey(childKey) !== "status") {
        continue;
      }
      visit(child, childKey, childPath, depth + 1);
    }
  }

  if (typeof root.status === "string" && !root.health && !root.systemHealth) {
    healthStatus = root.status;
  }

  visit(root, "dashboard", "", 0);

  const uniqueHealth = healthItems.filter(
    (item, index, list) =>
      list.findIndex((other) => other.name === item.name) === index,
  );

  return {
    generatedAt,
    healthStatus,
    healthItems: uniqueHealth,
    metrics: metrics.sort((a, b) => Number(b.queue) - Number(a.queue) || b.value - a.value),
    series: series.filter((item) => item.items.some((row) => row.value > 0) || item.items.length > 0),
  };
}

export function humanizeDashboardKey(key: string) {
  return key
    .replace(/ByStatus$/i, "")
    .replace(/(Counts?|Totals?|Summary|Breakdown|Metrics?)$/i, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/\bby(?=(outcome|status|type|category|domain)\b)/gi, "by ")
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function dashboardFieldLabel(key: string) {
  return titleCase(humanizeDashboardKey(key) || key);
}

export function mergeGatewayHealth(
  model: DashboardModel,
  health?: { status?: string; info?: unknown; details?: unknown },
): DashboardModel {
  if (model.healthStatus || model.healthItems.length || !health) return model;
  return {
    ...model,
    healthStatus: health.status,
    healthItems: healthItemsFrom({
      ...(isRecord(health.info) ? health.info : {}),
      ...(isRecord(health.details) ? health.details : {}),
    }),
  };
}
