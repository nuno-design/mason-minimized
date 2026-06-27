export type UserPlan = "Free" | "Pro" | "Team" | "Enterprise"
export type UserRole = "Owner" | "Admin" | "Developer" | "Viewer"

export type CurrentUser = {
  id: string
  name: string
  email: string
  role: UserRole
  workspaceName: string
  plan: UserPlan
  timezone: string
  joinedAt: string
}

export const CURRENT_USER: CurrentUser = {
  id: "u-yagyansh",
  name: "Yagyansh S. Kumar",
  email: "yagyansh.kumar@example.com",
  role: "Owner",
  workspaceName: "Davi",
  plan: "Team",
  timezone: "America/Los_Angeles",
  joinedAt: "Mar 14, 2026",
}

export type IntegrationStatus = "connected" | "available"

export type Integration = {
  id: string
  name: string
  description: string
  status: IntegrationStatus
  category: "alerts" | "code" | "issues" | "observability"
  connectedAt?: string
  connectedBy?: string
}

export const INTEGRATIONS: Integration[] = [
  {
    id: "slack",
    name: "Slack",
    description: "Send deploy and drift alerts to a channel",
    status: "available",
    category: "alerts",
  },
]

export type Invoice = {
  id: string
  date: string
  amount: number
  status: "paid" | "open" | "failed"
  periodLabel: string
}

export type BillingState = {
  plan: UserPlan
  monthlyCost: number
  seats: { used: number; total: number }
  nextInvoiceDate: string
  paymentMethod: { brand: string; last4: string; expires: string }
  invoices: Invoice[]
}

export const BILLING: BillingState = {
  plan: "Team",
  monthlyCost: 480,
  seats: { used: 8, total: 12 },
  nextInvoiceDate: "May 14, 2026",
  paymentMethod: { brand: "Visa", last4: "4242", expires: "08/29" },
  invoices: [
    { id: "inv-2026-04", date: "Apr 14, 2026", amount: 480, status: "paid", periodLabel: "Apr 2026" },
    { id: "inv-2026-03", date: "Mar 14, 2026", amount: 480, status: "paid", periodLabel: "Mar 2026" },
    { id: "inv-2026-02", date: "Feb 14, 2026", amount: 320, status: "paid", periodLabel: "Feb 2026" },
    { id: "inv-2026-01", date: "Jan 14, 2026", amount: 320, status: "paid", periodLabel: "Jan 2026" },
  ],
}

export type Session = {
  id: string
  device: string
  location: string
  lastActive: string
  current: boolean
}

export const SESSIONS: Session[] = [
  { id: "s-1", device: "Chrome on macOS", location: "San Francisco, CA", lastActive: "Active now", current: true },
  { id: "s-2", device: "Mason CLI", location: "us-east-1 runner", lastActive: "12 min ago", current: false },
  { id: "s-3", device: "Safari on iOS", location: "San Francisco, CA", lastActive: "2 days ago", current: false },
]

export type NotificationPrefs = {
  emailFrequency: "instant" | "digest" | "off"
  categories: {
    deploys: boolean
    drift: boolean
    insights: boolean
    security: boolean
    productUpdates: boolean
  }
}

export const NOTIFICATION_PREFS: NotificationPrefs = {
  emailFrequency: "instant",
  categories: {
    deploys: true,
    drift: true,
    insights: true,
    security: true,
    productUpdates: false,
  },
}

const THEME_LABELS: Record<string, string> = {
  aqua: "Aqua",
  gray: "Gray",
  olive: "Olive",
  sand: "Sand",
  storm: "Storm",
  light: "Light",
  custom: "Custom",
}

export function themeLabel(theme: string): string {
  return THEME_LABELS[theme] ?? theme
}
