"use client"

import * as React from "react"
import { ChevronDown, ChevronUp } from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

type NumberInputProps = Omit<
	React.ComponentProps<"input">,
	"type" | "value" | "onChange"
> & {
	value: number
	onChange: (value: number) => void
	step?: number
	min?: number
	max?: number
}

export function NumberInput({
	value,
	onChange,
	step = 1,
	min,
	max,
	className,
	disabled,
	...props
}: NumberInputProps) {
	const clamp = (n: number) => {
		if (Number.isNaN(n)) return min ?? 0
		if (min !== undefined) n = Math.max(min, n)
		if (max !== undefined) n = Math.min(max, n)
		return n
	}

	const atMax = max !== undefined && value >= max
	const atMin = min !== undefined && value <= min

	return (
		<div className={cn("relative inline-flex w-full", className)}>
			<Input
				type="number"
				value={Number.isFinite(value) ? value : ""}
				onChange={(e) => onChange(clamp(Number(e.target.value)))}
				disabled={disabled}
				className="pr-7 tabular-nums"
				{...props}
			/>
			<div className="pointer-events-none absolute inset-y-0.5 right-0.5 flex w-6 flex-col">
				<button
					type="button"
					tabIndex={-1}
					aria-label="Increment"
					onClick={() => onChange(clamp(value + step))}
					disabled={disabled || atMax}
					className="pointer-events-auto flex flex-1 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
				>
					<ChevronUp className="size-3" />
				</button>
				<button
					type="button"
					tabIndex={-1}
					aria-label="Decrement"
					onClick={() => onChange(clamp(value - step))}
					disabled={disabled || atMin}
					className="pointer-events-auto flex flex-1 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
				>
					<ChevronDown className="size-3" />
				</button>
			</div>
		</div>
	)
}
