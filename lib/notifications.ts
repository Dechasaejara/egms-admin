import type { Notification } from "@/lib/api/types";
import { stampBatchPath, stampJobPath, stampOrderPath } from "@/lib/stamp-nav";

const REFERENCE_PATHS: Record<string, (id: string) => string> = {
  license: (id) => `/licenses/${id}`,
  license_application: (id) => `/licenses/applications/${id}`,
  stamp_order: (id) => stampOrderPath(id),
  stamp_batch: (id) => stampBatchPath(id),
  stampbatch: (id) => stampBatchPath(id),
  uid_batch: (id) => stampJobPath(id),
  uid_generation_batch: (id) => stampJobPath(id),
  stamp: (id) => `/inventory/${id}`,
  compliance_case: (id) => `/compliance/cases/${id}`,
  compliance_alert: (id) => `/compliance/alerts/${id}`,
  inspection: (id) => `/compliance/cases/${id}`,
  organization: (id) => `/organizations/${id}`,
  kyc: (id) => `/organizations/${id}`,
};

export function notificationHref(notification: Pick<Notification, "referenceType" | "referenceId">) {
  if (!notification.referenceType || !notification.referenceId) return null;
  const key = notification.referenceType.toLowerCase().replace(/-/g, "_");
  const builder = REFERENCE_PATHS[key];
  return builder ? builder(notification.referenceId) : null;
}

export function notificationTitle(notification: Pick<Notification, "subject" | "body">) {
  return notification.subject?.trim() || notification.body?.trim() || "";
}

export function notificationPreview(notification: Pick<Notification, "subject" | "body">) {
  const subject = notification.subject?.trim();
  const body = notification.body?.trim();
  if (subject && body && subject !== body) return body;
  return body || subject || "";
}

/** Wave 9 §13: unread = delivered in-app row with null readAt. */
export function isNotificationUnread(notification: Pick<Notification, "readAt" | "status">) {
  if (notification.readAt) return false;
  const status = (notification.status ?? "").toUpperCase();
  if (status === "READ" || status === "FAILED" || status === "CANCELLED") return false;
  // Only DELIVERED (or legacy rows without status) count toward the badge/inbox unread style.
  if (status && status !== "DELIVERED") return false;
  return true;
}

export function countUnreadNotifications(notifications: Notification[]) {
  return notifications.filter(isNotificationUnread).length;
}
