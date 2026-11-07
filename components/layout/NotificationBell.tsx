"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  HeaderChromeButton,
  HeaderChromeMenu,
  HeaderChromePanel,
} from "@/components/layout/HeaderChrome";
import { GridIcon } from "@/components/ui/data-grid/icons";
import { useToast } from "@/components/ui/Toast";
import {
  getNotificationStreamTicketAction,
  getUnreadNotificationCountAction,
  listNotificationsAction,
  markNotificationReadAction,
} from "@/lib/actions/notifications";
import type { Notification, NotificationStreamPayload } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { t, queryFailureMessage, type Locale } from "@/lib/i18n";
import {
  isNotificationUnread,
  notificationHref,
  notificationPreview,
  notificationTitle,
} from "@/lib/notifications";
import { LoadingIndicator } from "@/components/ui/Feedback";

const RECONNECT_MS_MIN = 5000;
const RECONNECT_MS_MAX = 60_000;
const UNREAD_REFRESH_MS = 30_000;
const INBOX_LIMIT = 20;

function parseStreamPayload(raw: string): NotificationStreamPayload | null {
  try {
    return JSON.parse(raw) as NotificationStreamPayload;
  } catch {
    return null;
  }
}

export function NotificationBell({ locale }: { locale: Locale }) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [items, setItems] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [streamPaused, setStreamPaused] = useState(false);
  const reconnectTimerRef = useRef<number | undefined>(undefined);
  const reconnectDelayRef = useRef(RECONNECT_MS_MIN);
  const lastUnreadFetchRef = useRef(0);
  const sourceRef = useRef<EventSource | null>(null);
  const mountedRef = useRef(true);
  const openRef = useRef(open);
  openRef.current = open;

  const refreshUnread = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastUnreadFetchRef.current < UNREAD_REFRESH_MS) return;
    lastUnreadFetchRef.current = now;
    const result = await getUnreadNotificationCountAction();
    if (!mountedRef.current || !result.ok) return;
    setUnreadCount(result.data);
  }, []);

  const refreshInbox = useCallback(async () => {
    setPending(true);
    setError(undefined);
    const result = await listNotificationsAction({ page: 1, limit: INBOX_LIMIT });
    if (!mountedRef.current) return;
    setPending(false);
    if (!result.ok) {
      setError(queryFailureMessage(locale, result.error));
      return;
    }
    setItems(result.data.items);
    await refreshUnread();
  }, [locale, refreshUnread]);

  const handleMarkRead = useCallback(
    async (notification: Notification) => {
      if (!isNotificationUnread(notification)) return;
      const result = await markNotificationReadAction(notification.id);
      if (!result.ok) {
        toast.show(queryFailureMessage(locale, result.error), "error");
        return;
      }
      setItems((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, readAt: result.data.readAt ?? new Date().toISOString() }
            : item,
        ),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
    },
    [locale, toast],
  );

  const connectStream = useCallback(async () => {
    if (!mountedRef.current) return;
    sourceRef.current?.close();
    sourceRef.current = null;

    const ticketResult = await getNotificationStreamTicketAction();
    if (!mountedRef.current) return;
    if (!ticketResult.ok) {
      setStreamPaused(true);
      return;
    }

    const source = new EventSource(
      `/api/notifications/stream?ticket=${encodeURIComponent(ticketResult.data.ticket)}`,
    );
    sourceRef.current = source;

    source.addEventListener("ready", () => {
      if (!mountedRef.current) return;
      setStreamPaused(false);
      reconnectDelayRef.current = RECONNECT_MS_MIN;
      void refreshUnread();
    });

    source.addEventListener("notification", (event) => {
      if (!mountedRef.current) return;
      const payload = parseStreamPayload(event.data);
      if (!payload) return;
      setUnreadCount((current) => current + 1);
      const title = payload.subject?.trim() || payload.body?.trim();
      if (title) toast.show(title, "ok");
      if (openRef.current) void refreshInbox();
    });

    source.onerror = () => {
      source.close();
      if (!mountedRef.current) return;
      setStreamPaused(true);
      const delay = reconnectDelayRef.current;
      reconnectDelayRef.current = Math.min(delay * 2, RECONNECT_MS_MAX);
      reconnectTimerRef.current = window.setTimeout(() => {
        void connectStream();
      }, delay);
    };
  }, [refreshInbox, refreshUnread, toast]);

  useEffect(() => {
    mountedRef.current = true;
    void refreshUnread(true);
    void connectStream();
    return () => {
      mountedRef.current = false;
      sourceRef.current?.close();
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
    };
  }, [connectStream, refreshUnread]);

  useEffect(() => {
    if (!open) return;
    void refreshInbox();
  }, [open, refreshInbox]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const badge =
    unreadCount > 99 ? "99+" : unreadCount > 0 ? String(unreadCount) : undefined;
  const bellLabel =
    unreadCount > 0
      ? `${t(locale, "notifications.open")} (${t(locale, "notifications.unread", { count: unreadCount })})`
      : t(locale, "notifications.open");

  return (
    <HeaderChromeMenu>
      <div ref={rootRef} className="app-notification-bell">
        <HeaderChromeButton
          label={bellLabel}
          expanded={open}
          aria-controls={panelId}
          badge={badge}
          onClick={() => setOpen((current) => !current)}
        >
          <GridIcon name="bell" className="header-chrome-icon" />
        </HeaderChromeButton>

        {open ? (
          <HeaderChromePanel
            id={panelId}
            title={t(locale, "notifications.title")}
            align="end"
          >
            <div className="app-notification-panel-head">
              {unreadCount > 0 ? (
                <p className="app-notification-panel-meta">
                  {t(locale, "notifications.unread", { count: unreadCount })}
                </p>
              ) : null}
            </div>

            {streamPaused ? (
              <p className="app-notification-stream-note">
                {t(locale, "notifications.streamError")}
              </p>
            ) : null}

            {pending ? (
              <div className="app-notification-loading">
                <LoadingIndicator layout="compact" label={t(locale, "common.loading")} />
              </div>
            ) : null}
            {error ? (
              <p className="app-notification-meta app-notification-error">{error}</p>
            ) : null}

            {!pending && !error && items.length === 0 ? (
              <p className="app-notification-meta">{t(locale, "notifications.empty")}</p>
            ) : null}

            {!pending && !error && items.length ? (
              <ul className="app-notification-list">
                {items.map((notification) => {
                  const href = notificationHref(notification);
                  const unread = isNotificationUnread(notification);
                  const title = notificationTitle(notification);
                  const preview = notificationPreview(notification);
                  const content = (
                    <>
                      <span className="app-notification-item-title">{title}</span>
                      {preview && preview !== title ? (
                        <span className="app-notification-item-body">{preview}</span>
                      ) : null}
                      <span className="app-notification-item-meta">
                        {formatDate(notification.createdAt, locale)}
                      </span>
                    </>
                  );

                  return (
                    <li
                      key={notification.id}
                      className={[
                        "app-notification-item",
                        unread ? "is-unread" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {href ? (
                        <Link
                          href={href}
                          className="app-notification-item-link"
                          onClick={() => {
                            void handleMarkRead(notification);
                            setOpen(false);
                          }}
                        >
                          {content}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="app-notification-item-link"
                          onClick={() => void handleMarkRead(notification)}
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <p className="app-notification-panel-meta">
              <Link href="/notifications/preferences" onClick={() => setOpen(false)}>
                {t(locale, "notifications.preferences")}
              </Link>
            </p>
          </HeaderChromePanel>
        ) : null}
      </div>
    </HeaderChromeMenu>
  );
}
