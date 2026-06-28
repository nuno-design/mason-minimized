"use client"

import { MobileGate } from "@/components/mobile-gate"
import { Button } from "@/components/ui/button"
import { MasonIcon } from "@/components/mason-logo"
import { motion } from "framer-motion"
import {
 Bell,
 Check,
 ChevronDown,
 HelpCircle,
 Search,
 Settings,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useIsolatedChrome } from "@/lib/use-isolated-chrome"

const POLICIES: { name: string; description: string }[] = [
 { name: "ReadOnlyAccess", description: "View all resources across your account" },
 { name: "AmazonEC2FullAccess", description: "Manage VPCs, subnets, security groups, and EC2" },
 { name: "AmazonRDSFullAccess", description: "Provision and manage RDS databases" },
 { name: "AmazonECS_FullAccess", description: "Manage ECS clusters, services, and tasks" },
 { name: "AmazonS3FullAccess", description: "Manage S3 buckets and objects" },
 { name: "IAMFullAccess", description: "Create roles for Mason-managed resources" },
]

export default function AwsConsolePage() {
 const router = useRouter()
 const [allowing, setAllowing] = useState(false)
 useIsolatedChrome()

 function handleAllow() {
 if (allowing) return
 setAllowing(true)
 try {
 sessionStorage.setItem("mason_aws_account", "davi-prod")
 } catch {}
 setTimeout(() => router.push("/connect/scan"), 1200)
 }

 return (
 <MobileGate>
 <main className="relative flex min-h-svh flex-col bg-[#f2f3f3] text-[#16191f]">
 {/* AWS top nav */}
 <header className="sticky top-0 z-20 flex h-10 items-center justify-between bg-[#232f3e] px-4 text-white">
 <div className="flex items-center gap-4">
 <span className="tracking-tight text-[15px]">
 <span className="text-[#FF9900]">aws</span>
 </span>
 <nav className="hidden sm:flex items-center gap-4 text-xs">
 <span className="opacity-90">Services</span>
 <div className="flex h-6 w-48 lg:w-72 items-center gap-2 rounded-sm bg-white px-2 text-[#545b64]">
 <Search className="size-3.5" />
 <span className="text-xs">Search</span>
 </div>
 </nav>
 </div>
 <div className="flex items-center gap-2 sm:gap-4 text-xs">
 <Bell className="size-3.5 opacity-80" />
 <HelpCircle className="size-3.5 opacity-80 hidden sm:block" />
 <Settings className="size-3.5 opacity-80 hidden sm:block" />
 <span className="hidden sm:inline opacity-90">N. Virginia</span>
 <div className="flex items-center gap-1 opacity-90">
 <span className="hidden sm:inline">mason-customer</span>
 <ChevronDown className="size-3" />
 </div>
 </div>
 </header>

 {/* Service strip */}
 <div className="sticky top-10 z-20 flex h-9 items-center gap-4 overflow-x-auto whitespace-nowrap border-b border-[#d5dbdb] bg-white px-4 text-xs text-[#545b64] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
 <span className="text-[#16191f]">IAM</span>
 <span>Identity providers</span>
 <span>Roles</span>
 <span>Policies</span>
 <span>Users</span>
 </div>

 {/* Breadcrumb */}
 <div className="flex h-9 items-center gap-1.5 overflow-x-auto whitespace-nowrap px-4 sm:px-6 text-xs text-[#545b64] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
 <span>IAM</span>
 <span>›</span>
 <span>Roles</span>
 <span>›</span>
 <span>Create role</span>
 <span>›</span>
 <span className="text-[#16191f]">Review permissions</span>
 </div>

 <div className="flex-1 px-4 sm:px-6 pb-32">
 <motion.div
 initial={{ opacity: 0, y: 8 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ duration: 0.3, ease: "easeOut" }}
 className="mx-auto max-w-3xl"
 >
 {/* Page heading */}
 <div className="mb-4 flex items-center gap-3">
 <h1 className="text-[18px] sm:text-[22px] text-[#16191f]">
 Allow Mason to access your AWS account
 </h1>
 </div>

 {/* Trust card */}
 <div className="mb-4 rounded-md border border-[#d5dbdb] bg-white p-4 shadow-sm">
 <div className="flex items-start justify-between gap-4">
 <div className="flex items-center gap-3">
 <div className="flex size-10 items-center justify-center rounded-md bg-background">
 <MasonIcon className="h-3.5 w-auto text-primary" />
 </div>
 <div>
 <div className="text-sm text-[#16191f]">
 Mason
 </div>
 <div className="text-xs text-[#545b64]">
 Third-party access · Account ID 9876‑5432‑1098
 </div>
 </div>
 </div>
 <span className="rounded-sm border border-[#d5dbdb] bg-[#f2f3f3] px-2 py-0.5 text-[11px] text-[#545b64]">
 Trusted entity
 </span>
 </div>
 </div>

 {/* Policies card */}
 <div className="mb-4 overflow-hidden rounded-md border border-[#d5dbdb] bg-white shadow-sm">
 <div className="flex items-center justify-between border-b border-[#d5dbdb] bg-[#fafafa] px-4 py-3">
 <div>
 <div className="text-sm text-[#16191f]">
 Permissions policies
 </div>
 <div className="text-xs text-[#545b64]">
 {POLICIES.length} AWS managed policies will be attached to
 this role
 </div>
 </div>
 <span className="text-xs text-[#0073bb]">Filter policies</span>
 </div>
 <div className="grid grid-cols-[auto_1fr] sm:grid-cols-[auto_1fr_auto] items-center gap-x-4 border-b border-[#eaeded] bg-[#fafafa] px-4 py-2 text-[11px] uppercase tracking-wide text-[#545b64]">
 <span>Attach</span>
 <span>Policy name</span>
 <span className="hidden sm:block">Type</span>
 </div>
 {POLICIES.map((p, i) => (
 <div
 key={p.name}
 className={`grid grid-cols-[auto_1fr] sm:grid-cols-[auto_1fr_auto] items-center gap-x-4 px-4 py-3 ${
 i !== POLICIES.length - 1 ? "border-b border-[#eaeded]" : ""
 }`}
 >
 <span className="flex size-4 items-center justify-center rounded-[3px] border border-[#0073bb] bg-[#0073bb] text-white">
 <Check className="size-3" />
 </span>
 <div className="min-w-0">
 <div className="text-sm text-[#0073bb]">{p.name}</div>
 <div className="text-xs text-[#545b64]">
 {p.description}
 </div>
 </div>
 <span className="hidden sm:block rounded-sm border border-[#d5dbdb] bg-white px-2 py-0.5 text-[11px] text-[#545b64]">
 AWS managed
 </span>
 </div>
 ))}
 </div>

 </motion.div>
 </div>

 {/* Action bar — fixed full-width footer */}
 <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-end gap-2 border-t border-[#d5dbdb] bg-white px-4 sm:px-6 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-1px_0_rgba(0,0,0,0.04)]">
 <Button
 variant="secondary"
 size="sm"
 onClick={() => router.back()}
 className="rounded-sm border-[#aab7b8] bg-white text-[#16191f] hover:bg-[#f2f3f3]"
 >
 Cancel
 </Button>
 <Button
 size="sm"
 onClick={handleAllow}
 disabled={allowing}
 className="rounded-sm bg-[#ec7211] text-white hover:bg-[#eb5f07]"
 >
 {allowing ? "Allowing access…" : "Allow"}
 </Button>
 </div>
 </main>
 </MobileGate>
 )
}
