"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowUpRight, BookOpen, LifeBuoy, LogOut, Settings } from "lucide-react"

import { Avatar, AvatarInitials } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CURRENT_USER } from "@/lib/data/user-mock"
import { usePreferences } from "@/lib/preferences"

export function UserMenu() {
  const router = useRouter()
  const { avatarImage } = usePreferences()

  const goSettings = () => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname + window.location.search
      if (!path.startsWith("/settings")) {
        try {
          sessionStorage.setItem("mason_settings_return", path)
        } catch {}
      }
    }
    router.push("/settings")
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open user menu"
        className="rounded-full outline-none ring-offset-background transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring/50 data-[state=open]:opacity-80"
      >
        <Avatar size="default" image={avatarImage} alt={CURRENT_USER.name}>
          <AvatarInitials name={CURRENT_USER.name} />
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="flex items-center gap-2.5 p-1.5">
          <Avatar size="lg">
            <AvatarInitials name={CURRENT_USER.name} />
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm">{CURRENT_USER.name}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{CURRENT_USER.email}</p>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={goSettings}>
          <Settings />
          Settings
          <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => window.open("https://mason.dev", "_blank")}>
          <BookOpen />
          Documentation
          <ArrowUpRight className="ml-auto !size-3.5 text-muted-foreground" />
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => window.open("mailto:support@mason.dev")}>
          <LifeBuoy />
          Contact support
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/")}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
