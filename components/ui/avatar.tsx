import * as React from "react"

import { cn } from "@/lib/utils"

type AvatarSize = "sm" | "default" | "lg"

const sizeClass: Record<AvatarSize, string> = {
  sm: "h-[24px] w-[24px] text-xs",
  default: "h-[32px] w-[32px] text-xs",
  lg: "h-[40px] w-[40px] text-xs",
}

function Avatar({
  className,
  size = "default",
  image,
  alt,
  children,
  ...props
}: React.ComponentProps<"span"> & {
  size?: AvatarSize
  /** Optional profile picture URL/data URL — falls back to children when absent */
  image?: string | null
  alt?: string
}) {
  return (
    <span
      data-slot="avatar"
      data-size={size}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary bg-clip-padding text-secondary-foreground shadow-sm",
        sizeClass[size],
        className,
      )}
      {...props}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={alt ?? ""} className="size-full object-cover" />
      ) : (
        children
      )}
    </span>
  )
}

function AvatarInitials({
  name,
  className,
  ...props
}: React.ComponentProps<"span"> & { name: string }) {
  const initials = React.useMemo(() => {
    const parts = name.trim().split(/\s+/).slice(0, 2)
    return parts.map((p) => p[0]?.toUpperCase() ?? "").join("")
  }, [name])
  return (
    <span aria-hidden className={cn("leading-none", className)} {...props}>
      {initials || "?"}
    </span>
  )
}

export { Avatar, AvatarInitials }
