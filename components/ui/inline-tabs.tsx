"use client"

import * as React from "react"
import { motion } from "framer-motion"

import { cn } from "@/lib/utils"

type InlineTabsItem<T extends string> = {
  value: T
  label: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
}

function InlineTabs<T extends string>({
  items,
  value,
  onValueChange,
  layoutId,
  className,
  padding = "default",
}: {
  items: InlineTabsItem<T>[]
  value: T
  onValueChange: (value: T) => void
  layoutId: string
  className?: string
  padding?: "default" | "comfortable"
}) {
  const xPad = padding === "comfortable" ? 2 : 1
  return (
    <div
      className={cn(
        "relative inline-flex min-w-full items-center gap-1 border-b border-separator",
        className,
      )}
    >
      {items.map((tab, idx) => {
        const isFirst = idx === 0
        const isActive = value === tab.value
        const Icon = tab.icon
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onValueChange(tab.value)}
            className={cn(
              "relative inline-flex items-center gap-1.5 whitespace-nowrap py-2.5 text-sm font-medium transition-colors",
              isFirst
                ? xPad === 2
                  ? "pr-2"
                  : "pr-1"
                : xPad === 2
                  ? "px-2"
                  : "px-1",
              isActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {Icon && <Icon className="size-4" />}
            {tab.label}
            {isActive && (
              <motion.span
                layoutId={layoutId}
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -bottom-px h-0.5 bg-primary",
                  isFirst
                    ? xPad === 2
                      ? "left-0 right-2"
                      : "left-0 right-1"
                    : xPad === 2
                      ? "left-2 right-2"
                      : "left-1 right-1",
                )}
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
          </button>
        )
      })}
    </div>
  )
}

export { InlineTabs, type InlineTabsItem }
