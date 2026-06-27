"use client"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Filter } from "lucide-react"

export function FilterPopover({
 activeCount,
 onClear,
 children,
}: {
 activeCount: number
 onClear: () => void
 children: React.ReactNode
}) {
 return (
 <Popover>
 <PopoverTrigger asChild>
 <Button variant="secondary" size="icon-sm" className="relative" aria-label="Filter">
 <Filter className="size-3.5" />
 {activeCount > 0 && (
 <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-foreground text-[9px] tabular-nums text-background">
 {activeCount}
 </span>
 )}
 </Button>
 </PopoverTrigger>
 <PopoverContent align="end" className="w-72 gap-0 p-0">
 {children}
 {activeCount > 0 && (
 <div className="border-t border-separator p-2">
 <Button
 variant="ghost"
 size="sm"
 onClick={onClear}
 className="w-full justify-start text-muted-foreground"
 >
 Clear filters
 </Button>
 </div>
 )}
 </PopoverContent>
 </Popover>
 )
}

export function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
 return (
 <div className="border-b border-separator p-2 last:border-b-0">
 <div className="mb-1 px-1 text-[11px] uppercase tracking-wider text-muted-foreground">
 {label}
 </div>
 <div className="flex flex-col">{children}</div>
 </div>
 )
}

export function FilterCheckRow({
 checked,
 onChange,
 label,
 leading,
}: {
 checked: boolean
 onChange: (v: boolean) => void
 label: React.ReactNode
 leading?: React.ReactNode
}) {
 return (
 <label className="flex cursor-pointer items-center gap-2 rounded-md p-1 text-sm transition-colors hover:bg-muted/50">
 <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)} />
 {leading}
 <span className="truncate">{label}</span>
 </label>
 )
}

export function toggleSet<T>(set: Set<T>, value: T, on: boolean): Set<T> {
 const next = new Set(set)
 if (on) next.add(value)
 else next.delete(value)
 return next
}
