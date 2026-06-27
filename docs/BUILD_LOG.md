# Build log

## 2025-04-08 — Project foundation

### What changed
- Created `docs/PRD.md` with product context, sandbox flow, tech stack, and design philosophy
- Created `.cursor/rules/design.mdc` — design system and styling conventions (always-on rule)
- Created `.cursor/rules/docs.mdc` — documentation maintenance rule (always-on rule)
- Created `docs/COPY.md` — UI copy reference
- Created `docs/BUILD_LOG.md` — this file
- Changed default theme from `system` to `dark` in `components/theme-provider.tsx`

### Decisions
- Dark-first design: all screens designed and verified in dark mode before light mode
- Monochromatic neutral palette only — no brand accent color
- All mock data to live in `lib/data/` as typed TypeScript exports
- shadcn/ui is the sole component library; check shadcn directory before building custom components
- Framer Motion for all animations (to be installed when first needed)
- Single chronological build log over per-component docs

### Open items
- Framer Motion not yet installed — add when building first animated screen
- Route structure not yet scaffolded — will be created screen by screen
- `lib/data/` directory not yet created — will be populated per-screen

## 2026-04-09 — Sandbox onboarding flow (screens 2–4)

### What changed
- Wired sign-up page auth buttons and email form to navigate to `/demo`
- Created `lib/data/apps.ts` with typed mock data for 3 demo apps (to-do, blog platform, real-time chat) including resources, costs, auto-configurations, and canvas positions
- Built `/demo` — demo app picker with 3 app cards, complexity badges, resource counts
- Built `/plan?app={id}` — plan review with primary/secondary resource lists, auto-configurations, cost estimates, and deploy button
- Built `/deploy?app={id}` — two-phase deploy screen: animated resource provisioning progress, then interactive infrastructure canvas with draggable nodes and SVG edge connections
- Installed shadcn `badge` component
- Created `components/infra-node.tsx` — draggable Framer Motion infrastructure node
- Created `components/infra-canvas.tsx` — SVG edge layer + node layout
- Created `components/deploy-progress.tsx` — deploy progress list with status indicators
- Updated `docs/PRD.md` with routes and build status for screens 2–4
- Updated `docs/COPY.md` with UI copy for screens 2–4

### Decisions
- URL search params (`?app=todo`) for cross-page state instead of a global store
- Vanilla React + SVG for infrastructure canvas (no graph library dependency)
- Framer Motion `drag` for node repositioning with live edge re-rendering
- Sequential deploy animation with staggered delays to simulate real provisioning
- Three demo apps chosen to showcase different infrastructure complexity: simple (6 resources), medium (8 resources), complex (9 resources)

### Open items
- Screens 5 (Insights) and 6 (Connect AWS) not yet built
- Light mode not yet verified on new screens

## 2026-04-16 — Plan layout stickiness and scroll scope

### What changed
- Updated `/plan` layout to lock the viewport and keep the top header pinned.
- Made the right configuration sheet remain fixed while editing resources.
- Scoped scrolling to the left plan column so only the resource review area scrolls.
- Added an explicit spacer below the `/plan` deploy CTA to guarantee visible breathing room and scroll past the button.
- Matched the `/plan` sticky header background to the rest of the app shell (solid background, no translucent blur).
- Added the same hover surface-color transition from demo cards to `/plan` primary and supporting resource rows.
- Made the full `/plan` resource row clickable (keyboard accessible) in addition to the pencil action.
- Added subtle `border-border` outlines to demo app cards and all plan cards for consistent surface definition.
- Synced `/plan` card surfaces to the current `/demo` card treatment (`bg-card` with `border-border/50`) for visual parity.
- Updated `docs/PRD.md` with plan interaction notes.
- Updated `docs/COPY.md` with missing plan cost helper copy.

### Decisions
- Keep the sticky behavior route-local to `/plan` rather than changing the shared navbar globally.
- Use `h-svh` + `overflow-hidden` on the page shell and `overflow-y-auto` on the left column for predictable split-pane behavior.

### Open items
- Verify the same split-pane behavior on narrower breakpoints when the right sheet is open.
