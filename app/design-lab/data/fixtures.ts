import { ListChecks, MessagesSquare, Newspaper, type LucideIcon } from "lucide-react"

export const variantEase = [0.16, 1, 0.3, 1] as const

export type DemoCard = {
  id: "todo" | "blog" | "chat"
  name: string
  description: string
  complexity: "simple" | "medium" | "complex"
  complexityRank: 1 | 2 | 3
  Icon: LucideIcon
}

export const demoCards: DemoCard[] = [
  {
    id: "todo",
    name: "To-Do App",
    description: "A simple task manager with persistent storage.",
    complexity: "simple",
    complexityRank: 1,
    Icon: ListChecks,
  },
  {
    id: "blog",
    name: "Blog Platform",
    description: "Content management with image uploads and storage.",
    complexity: "medium",
    complexityRank: 2,
    Icon: Newspaper,
  },
  {
    id: "chat",
    name: "Real-Time Chat",
    description: "Messaging with WebSocket connections and caching.",
    complexity: "complex",
    complexityRank: 3,
    Icon: MessagesSquare,
  },
]

export const variantMeta = {
  A: {
    title: "Hero + Alternates",
    subtitle: "Recommended path · Spacious",
    rationale:
      "Surfaces a featured 'start here' app at hero scale and tucks the two alternates as smaller cards beneath. Solves 'all apps look the same' by making one obviously the easy entry point.",
    diff: "Hero card · 2 alternates · Recommended badge · Display heading",
  },
  B: {
    title: "Differentiated Cards",
    subtitle: "3-up grid · Comfortable",
    rationale:
      "Three cards side-by-side, each with its own chrome — clean → bordered accent → glass with corner ticks. Complexity reads visually before you read the label, so the apps no longer feel identical.",
    diff: "3-up grid · Distinct card chrome · Complexity dots · Centered",
  },
  C: {
    title: "Numbered Editorial",
    subtitle: "Stacked list · Comfortable",
    rationale:
      "A 01/02/03 editorial list with display type and a complexity ramp visual per row. Narrative-led: 'from quick to complex' becomes the spine of the page.",
    diff: "Numbered rows · Display type · Complexity bars · Vertical rhythm",
  },
  D: {
    title: "Narrative Hero",
    subtitle: "Marketing-led · Spacious",
    rationale:
      "A big editorial sentence sells what Mason is about to do; the three apps sit below as wide horizontal bars. Closest to 'get excited, then pick'.",
    diff: "Display sentence · Wide horizontal app bars · Quiet metadata",
  },
  E: {
    title: "Asymmetric / Distinctive",
    subtitle: "Surprise direction · Spacious",
    rationale:
      "Three cards arranged off-grid with corner ticks and faint connection lines hinting at infrastructure. Different visual personality from auth, and the apps feel like distinct objects, not buttons.",
    diff: "Off-grid layout · Corner ticks · Connection lines · Layered cards",
  },
} as const
