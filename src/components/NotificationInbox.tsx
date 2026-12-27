import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, Clock, Pin, Plus, Trash2 } from 'lucide-react';
import { Appearance, NotificationItem, NotificationPriority, TerminalPalette } from '../types';
import {
  hasNativeNotificationPermission,
  requestNativeNotificationPermission,
  triggerHaptic,
} from '../lib/androidBridge';
import { TerminalButton, TerminalCard, TerminalInput } from './TerminalCard';

interface NotificationInboxProps {
  appearance: Appearance;
  palette: TerminalPalette;
  notifications: NotificationItem[];
  onUpdate: (next: NotificationItem[]) => void;
  onCommand: (cmd: string) => void;
  onNotice: (msg: string) => void;
}

type InboxFilter = 'all' | 'unread' | 'digest' | 'pinned' | 'snoozed';

function formatRelative(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

export const NotificationInbox: React.FC<NotificationInboxProps> = ({
  appearance,
  palette,
  notifications,
  onUpdate,
  onCommand,
  onNotice,
}) => {
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [composeOpen, setComposeOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftPriority, setDraftPriority] = useState<NotificationPriority>('normal');
  const [permState, setPermState] = useState<string>(() => {
    const native = hasNativeNotificationPermission();
    if (native === true) return 'granted';
    if (native === false) return 'default';
    return typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  });

  const now = Date.now();

  const filtered = useMemo(() => {
    const list = notifications.filter((n) => {
      const isSnoozed = Boolean(n.snoozedUntil && n.snoozedUntil > now);
      if (filter === 'snoozed') return isSnoozed;
      if (isSnoozed) return false;
      if (filter === 'unread') return !n.read;
      if (filter === 'digest') return n.priority === 'digest';
      if (filter === 'pinned') return Boolean(n.pinned);
      return true;
    });
    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (a.read !== b.read) return a.read ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
  }, [filter, notifications, now]);

  const unreadCount = notifications.filter((n) => !n.read && !(n.snoozedUntil && n.snoozedUntil > now)).length;
  const snoozedCount = notifications.filter((n) => Boolean(n.snoozedUntil && n.snoozedUntil > now)).length;

  const requestSystemPerm = async () => {
    if (hasNativeNotificationPermission() !== null) {
      requestNativeNotificationPermission();
      onNotice('Allow notifications in the Android prompt or Settings, then return here.');
      window.setTimeout(() => {
        const next = hasNativeNotificationPermission();
        if (next !== null) setPermState(next ? 'granted' : 'default');
      }, 1500);
      return;
    }
    if (typeof Notification === 'undefined') {
      onNotice('System notifications require HTTPS or the Android APK.');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setPermState(res);
      onNotice(res === 'granted' ? 'Browser notifications enabled.' : 'Notifications remain quiet.');
    } catch {
      onNotice('Could not request notification permission.');
    }
  };

  const addNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    const item: NotificationItem = {
      id: `ntf-${Date.now()}`,
      source: 'Quick Ping',
      title: draftTitle.trim(),
      body: draftBody.trim() || 'Saved to your SHAMBO inbox.',
      priority: draftPriority,
      createdAt: Date.now(),
      read: false,
    };
    onUpdate([item, ...notifications]);
    if (permState === 'granted' && typeof Notification !== 'undefined') {
      try {
        new Notification(item.title, { body: item.body, icon: '/pwa-192x192.png' });
      } catch {
        // Fallback silently inside iframe
      }
    }
    setDraftTitle('');
    setDraftBody('');
    setComposeOpen(false);
    triggerHaptic(10);
    onNotice('Added to notification inbox.');
  };

  return (
    <div className="flex flex-col gap-4">
      <TerminalCard
        title={`Notification Inbox · ${unreadCount} unread`}
        appearance={appearance}
        palette={palette}
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            {permState !== 'granted' && permState !== 'unsupported' && (
              <TerminalButton palette={palette} onClick={requestSystemPerm}>
                <Bell size={13} />
                Enable alerts
              </TerminalButton>
            )}
            <TerminalButton palette={palette} onClick={() => setComposeOpen((v) => !v)}>
              <Plus size={13} />
              New ping
            </TerminalButton>
            {unreadCount > 0 && (
              <TerminalButton
                palette={palette}
                onClick={() => onUpdate(notifications.map((n) => ({ ...n, read: true })))}
              >
                <CheckCheck size={13} />
                Read all
              </TerminalButton>
            )}
          </div>
        }
      >
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'All'],
              ['unread', `Unread (${unreadCount})`],
              ['digest', 'Smart digest'],
              ['pinned', 'Pinned'],
              ['snoozed', `Snoozed (${snoozedCount})`],
            ] as [InboxFilter, string][]
          ).map(([id, label]) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className="cursor-pointer whitespace-nowrap border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors"
                style={{
                  borderColor: active ? palette.primary : palette.line,
                  backgroundColor: active ? `${palette.primary}22` : 'transparent',
                  color: active ? palette.primary : palette.muted,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {composeOpen && (
          <form
            onSubmit={addNotification}
            className="flex flex-col gap-2 border-y py-3"
            style={{ borderColor: palette.line }}
          >
            <TerminalInput
              palette={palette}
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Reminder or alert title"
              required
            />
            <TerminalInput
              palette={palette}
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              placeholder="Optional note or detail"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(['urgent', 'normal', 'digest'] as NotificationPriority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setDraftPriority(p)}
                    className="cursor-pointer border px-2 py-1 font-mono text-[11px] capitalize"
                    style={{
                      borderColor: draftPriority === p ? palette.primary : palette.line,
                      backgroundColor: draftPriority === p ? `${palette.primary}22` : 'transparent',
                      color: draftPriority === p ? palette.primary : palette.muted,
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <TerminalButton palette={palette} variant="primary" type="submit">
                Add alert
              </TerminalButton>
            </div>
          </form>
        )}

        {filtered.length === 0 ? (
          <div className="py-8 text-center font-mono text-xs" style={{ color: palette.muted }}>
            Inbox zero for this view.
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: `${palette.line}80` }}>
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0"
                style={{ opacity: item.read ? 0.72 : 1 }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]" style={{ color: palette.muted }}>
                      <span
                        className="font-bold"
                        style={{
                          color:
                            item.priority === 'urgent'
                              ? '#F7768E'
                              : item.priority === 'digest'
                              ? palette.secondary
                              : palette.primary,
                        }}
                      >
                        {item.source}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">{formatRelative(item.createdAt)}</span>
                      {item.pinned && <span>· PINNED</span>}
                      {item.priority === 'digest' && <span>· DIGEST</span>}
                    </div>
                    <div className="mt-0.5 text-sm font-semibold" style={{ color: palette.text }}>
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed" style={{ color: palette.muted }}>
                      {item.body}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {item.actionCommand && (
                    <TerminalButton
                      palette={palette}
                      variant="primary"
                      onClick={() => {
                        onUpdate(notifications.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
                        onCommand(item.actionCommand!);
                      }}
                    >
                      Open
                    </TerminalButton>
                  )}
                  <TerminalButton
                    palette={palette}
                    onClick={() =>
                      onUpdate(notifications.map((n) => (n.id === item.id ? { ...n, read: !n.read } : n)))
                    }
                  >
                    {item.read ? 'Mark unread' : 'Mark read'}
                  </TerminalButton>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(notifications.map((n) => (n.id === item.id ? { ...n, pinned: !n.pinned } : n)))
                    }
                    className="inline-flex h-8 cursor-pointer items-center gap-1 border px-2 font-mono text-[11px] oma-hover"
                    style={{
                      borderColor: item.pinned ? palette.primary : palette.line,
                      color: item.pinned ? palette.primary : palette.muted,
                    }}
                    title="Pin"
                  >
                    <Pin size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdate(
                        notifications.map((n) =>
                          n.id === item.id
                            ? { ...n, snoozedUntil: n.snoozedUntil && n.snoozedUntil > now ? undefined : now + 3600_000 }
                            : n
                        )
                      );
                      onNotice(item.snoozedUntil && item.snoozedUntil > now ? 'Unsnoozed.' : 'Snoozed for 1 hour.');
                    }}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 border px-2 font-mono text-[11px] oma-hover"
                    style={{ borderColor: palette.line, color: palette.muted }}
                    title="Snooze 1h"
                  >
                    <Clock size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate(notifications.filter((n) => n.id !== item.id))}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 border px-2 font-mono text-[11px] oma-hover"
                    style={{ borderColor: palette.line, color: palette.muted }}
                    title="Dismiss"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </TerminalCard>
    </div>
  );
};
