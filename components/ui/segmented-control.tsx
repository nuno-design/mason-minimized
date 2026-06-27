"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export type SegmentedControlOption = {
	value: string
	label?: string
	icon?: React.ComponentType<{ className?: string }>
	suffix?: string
	ariaLabel?: string
}

export function SegmentedControl({
	value,
	onChange,
	options,
	layoutId,
}: {
	value: string
	onChange: (v: string) => void
	options: SegmentedControlOption[]
	layoutId?: string
}) {
	const reactId = React.useId()
	const id = layoutId ?? `segmented-${reactId}`
	const iconOnly = options.every((o) => o.icon && !o.label)
	return (
		<ToggleGroup
			type="single"
			value={value}
			onValueChange={(v) => v && onChange(v)}
			spacing={2}
			className="self-start gap-0.5 rounded-md border border-border bg-muted bg-clip-padding p-0 shadow-xs"
		>
			{options.map((o) => {
				const active = value === o.value
				const Icon = o.icon
				return (
					<ToggleGroupItem
						key={o.value}
						value={o.value}
						aria-label={o.ariaLabel ?? (iconOnly ? o.value : undefined)}
						className={`relative h-6 min-w-0 rounded-sm border-0 bg-transparent text-xs font-medium text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-transparent data-[state=on]:text-card-foreground ${
							iconOnly ? "aspect-square px-0" : "px-2.5"
						}`}
					>
						{active && (
							<motion.div
								layoutId={id}
								className="absolute inset-0 rounded-sm border border-foreground/10 bg-secondary shadow-xs"
								transition={{ type: "spring", stiffness: 500, damping: 35 }}
							/>
						)}
						<span className="relative z-10 inline-flex items-center gap-1.5">
							{Icon && <Icon className="size-3.5" />}
							{o.label}
							{o.suffix && (
								<span className={active ? "text-muted-foreground" : "text-muted-foreground/70"}>
									{o.suffix}
								</span>
							)}
						</span>
					</ToggleGroupItem>
				)
			})}
		</ToggleGroup>
	)
}
