"use client"

import { useEffect, useState } from "react"
import type { ActivityEvent } from "@/lib/data/account-mock"
import type { LogEntry } from "@/lib/data/mock-logs"

/**
 * Cross-route store for activity events and log entries generated during the
 * current session — primarily plan applies from the project flow. Persisted
 * to sessionStorage so they survive route changes (project → account →
 * back) but not full reloads. A custom event keeps mounted readers in sync.
 */

const ACTIVITY_KEY = "mason_extra_activity"
const LOGS_KEY = "mason_extra_logs" // value: { [appId]: LogEntry[] }
const EVENT = "mason-extra-store-changed"

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function safeWrite(key: string, value: unknown) {
  if (typeof window === "undefined") return
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new CustomEvent(EVENT))
  } catch {
    // ignore — quota / private mode
  }
}

export function readExtraActivity(): ActivityEvent[] {
  return safeRead<ActivityEvent[]>(ACTIVITY_KEY, [])
}

export function appendExtraActivity(event: ActivityEvent) {
  const next = [event, ...readExtraActivity()]
  safeWrite(ACTIVITY_KEY, next)
}

type LogsByApp = Record<string, LogEntry[]>

export function readExtraLogs(appId: string): LogEntry[] {
  const map = safeRead<LogsByApp>(LOGS_KEY, {})
  return map[appId] ?? []
}

export function appendExtraLogs(appId: string, entries: LogEntry[]) {
  const map = safeRead<LogsByApp>(LOGS_KEY, {})
  map[appId] = [...entries, ...(map[appId] ?? [])]
  safeWrite(LOGS_KEY, map)
}

function useStoreSync<T>(read: () => T): T {
  const [value, setValue] = useState<T>(() => read())
  useEffect(() => {
    const handler = () => setValue(read())
    window.addEventListener(EVENT, handler)
    return () => window.removeEventListener(EVENT, handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return value
}

export function useExtraActivity(): ActivityEvent[] {
  return useStoreSync(readExtraActivity)
}

export function useExtraLogs(appId: string): LogEntry[] {
  return useStoreSync(() => readExtraLogs(appId))
}
