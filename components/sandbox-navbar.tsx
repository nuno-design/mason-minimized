"use client"

import { Button } from "@/components/ui/button"
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuItem,
 DropdownMenuSeparator,
 DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Check, ChevronDown, Menu, Plus, Rocket, SquarePen, X } from "lucide-react"
import { MasonIcon } from "@/components/mason-logo"
import { UserMenu } from "@/components/user-menu"
import { useRouter } from "next/navigation"

export function SandboxNavbar({
 onCancel,
 awsAccount,
 home,
 pendingChanges,
 onReviewChanges,
 onMenuOpen,
}: {
 onCancel?: () => void
 awsAccount?: string
 home?: boolean
 pendingChanges?: number
 onReviewChanges?: () => void
 onMenuOpen?: () => void
} = {}) {
 const router = useRouter()

 return (
 <header className="sticky top-0 z-30 h-12 border-b border-separator bg-background px-4">
 <div className="flex h-full items-center justify-between">
 <div className="flex items-center gap-3">
 {onMenuOpen && (
 <button
 type="button"
 onClick={onMenuOpen}
 aria-label="Open navigation"
 className="flex items-center rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50 md:hidden"
 >
 <Menu className="size-5" />
 </button>
 )}
 <button
 type="button"
 onClick={() => router.push("/account")}
 aria-label="Mason account home"
 className="flex items-center rounded-sm transition-opacity hover:opacity-70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
 >
 <MasonIcon className="h-3.5 w-auto text-primary" />
 </button>
 {!home && awsAccount && (
 <>
 <span className="ml-1 text-sm text-muted-foreground">/</span>
 <SplitBreadcrumb
 label={awsAccount}
 onLabelClick={() => router.push("/account")}
 menuWidth="w-56"
 menu={
 <>
 <DropdownMenuItem className="justify-between">
 {awsAccount}
 <Check className="size-4" />
 </DropdownMenuItem>
 <DropdownMenuSeparator />
 <DropdownMenuItem onSelect={() => router.push("/connect")}>
 <Plus className="size-4" />
 Connect another account
 </DropdownMenuItem>
 </>
 }
 />
 </>
 )}
 </div>
 <div className="flex items-center gap-2 sm:gap-3">
 {onCancel ? (
 <Button
 variant="ghost"
 size="icon-sm"
 onClick={onCancel}
 aria-label="Cancel"
 className="text-muted-foreground"
 >
 <X />
 </Button>
 ) : pendingChanges && pendingChanges > 0 && awsAccount ? (
 <div className="flex items-center gap-2 sm:gap-3">
 <button
 type="button"
 onClick={onReviewChanges}
 className="hidden items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50 sm:inline-flex"
 >
 <SquarePen className="size-3.5" />
 <span>
 <span className="tabular-nums text-foreground">{pendingChanges}</span> modification{pendingChanges === 1 ? "" : "s"}
 </span>
 </button>
 <Button variant="default" size="sm" onClick={onReviewChanges}>
 <Rocket className="size-4" />
 <span className="hidden sm:inline">Review &amp; deploy</span>
 <span className="sm:hidden">Deploy ({pendingChanges})</span>
 </Button>
 </div>
 ) : null}
 {!onCancel && awsAccount && <UserMenu />}
 </div>
 </div>
 </header>
 )
}

function SplitBreadcrumb({
 label,
 onLabelClick,
 menu,
 menuWidth = "w-52",
}: {
 label: string
 onLabelClick: () => void
 menu: React.ReactNode
 menuWidth?: string
}) {
 return (
 <div className="-mx-1 -my-1 flex items-center text-sm">
 <Button
 variant="ghost"
 size="xs"
 onClick={onLabelClick}
 className="max-w-[120px] truncate rounded-r-none text-sm sm:max-w-none"
 >
 {label}
 </Button>
 <DropdownMenu>
 <DropdownMenuTrigger asChild>
 <Button
 variant="ghost"
 size="icon-xs"
 aria-label={`${label} menu`}
 className="rounded-l-none"
 >
 <ChevronDown className="size-4" />
 </Button>
 </DropdownMenuTrigger>
 <DropdownMenuContent align="start" className={menuWidth}>
 {menu}
 </DropdownMenuContent>
 </DropdownMenu>
 </div>
 )
}
