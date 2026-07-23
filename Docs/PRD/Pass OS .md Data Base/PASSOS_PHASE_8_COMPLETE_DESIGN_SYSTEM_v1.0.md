# PassOS Project Brain — Phase 8 Complete Design System

**Document ID:** PASSOS-PB-08  
**Document Type:** Design System, Brand Foundations, Tokens, Components, States, Accessibility, Arabic/RTL, Scanner Field Mode, White Label, and Data Visualization  
**Version:** 1.0  
**Status:** Active Design System Baseline  
**Owner:** Ahmed / PassOS Product Brain  
**Created:** 2026-07-14  
**Last Updated Phase:** Phase 8 — Design System  
**Depends On:** PASSOS-PB-00 through PASSOS-PB-07  
**Market Context:** Egypt-first, MENA-ready, globally configurable  
**Primary Release Focus:** PassOS Community Access  
**Confidentiality:** Internal Product, Design, Engineering, QA, Operations, Commercial, and AI Source of Truth  

---

# 0. Classification and Governance

## 0.1 Classification

| Classification | Meaning |
|---|---|
| **Locked Decision** | Binding design-system rule |
| **Research-Based** | Direction supported by product context or accessibility standards |
| **Assumption** | Working choice requiring visual/usability validation |
| **Proposal** | Recommended visual or component direction pending prototype testing |
| **Future Enhancement** | Deliberately deferred capability |
| **Superseded** | Historical design direction replaced by this document |

## 0.2 Governance Rule

A material design-system change requires review of:

- Accessibility
- Arabic/RTL
- scanner field conditions
- white-label compatibility
- semantic status meaning
- component behavior
- implementation cost
- backward compatibility
- analytics and testing
- release/version impact

---

# 1. Purpose

This document defines the visual, structural, and component language of PassOS.

It converts the UX specification into:

- Brand foundations
- Design principles
- Color architecture
- Semantic status tokens
- Typography
- Arabic typography
- Spacing
- Layout grids
- Breakpoints
- Shape
- Elevation
- Iconography
- Motion
- Components
- Forms
- Tables
- Charts
- Navigation
- Feedback
- Scanner field mode
- User pass mode
- Admin density modes
- White-label architecture
- Accessibility requirements
- Component states
- Design-token governance
- Implementation and QA rules

This document governs all six PassOS application environments.

---

# 2. Scope

The design system covers:

1. User Web
2. User Mobile
3. Admin Web
4. Admin Mobile
5. Scanner / Guard App
6. PassOS Platform Console

It also governs:

- Responsive states
- Print layouts
- Email and notification templates
- QR pass presentation
- Kiosk/fixed scanner layouts
- Reports and data visualizations
- White-label themes
- Dark/light appearance strategy
- Arabic/English parity

This document does not finalize:

- Final logo artwork
- Final marketing website
- Final production font licensing
- Final illustration library
- Final native app icon
- Final visual QA screenshots
- Final Figma library structure
- Complete screen inventory

---

# 3. Status

**Locked Decision**

PassOS uses a token-driven, accessible, bilingual design system with:

- One canonical visual language
- Semantic status colors
- Role-specific density
- Dedicated scanner field mode
- Arabic/RTL parity
- Controlled white-label overrides
- Shared components across web and mobile
- No customer-specific component forks

---

# 4. Design Principles

## DS-P-001 — Trust Before Decoration

The interface must feel secure, controlled, and understandable.

## DS-P-002 — Status Is Semantic

Color, icon, text, shape, and sound work together.

## DS-P-003 — Field Conditions Are First-Class

Scanner screens are designed for sunlight, low light, noise, motion, gloves, and stress.

## DS-P-004 — Arabic Is Native

Arabic typography and layout are designed from the same foundation as English.

## DS-P-005 — One Core, Many Brands

White label changes approved tokens and content—not component behavior or safety meaning.

## DS-P-006 — Density Matches Role

Visitors see simplicity. Admins see structured detail. Platform operators may use high density.

## DS-P-007 — Every State Has a Visual Contract

Loading, empty, error, offline, stale, restricted, and archived states are designed explicitly.

## DS-P-008 — Critical Actions Are Visually Distinct

Destructive and privileged actions cannot be mistaken for ordinary actions.

## DS-P-009 — Data Must Remain Interpretable

Charts and tables must expose definitions, freshness, and scope.

## DS-P-010 — Motion Explains Change

Motion is functional, brief, and optional.

---

# 5. Brand Foundation

## 5.1 Product Name

**PassOS**

## 5.2 Category

**Universal QR Access Operating System**

## 5.3 Tagline

**One Pass. Every Access.**

Arabic:

**تصريح واحد. لكل دخول.**

## 5.4 Core Promise

**Create. Scan. Verify. Control.**

Arabic:

**أنشئ. امسح. تحقق. تحكم.**

## 5.5 Brand Personality

PassOS should feel:

- Trustworthy
- precise
- calm
- operational
- modern
- configurable
- secure
- human
- regionally relevant
- enterprise-capable

PassOS should not feel:

- playful at critical moments
- militaristic
- surveillance-heavy
- event-only
- consumer-social
- overly technical
- visually noisy
- luxury-exclusive

## 5.6 Brand Voice

- Clear
- direct
- non-alarmist
- action-oriented
- respectful
- bilingual
- evidence-based
- concise in field contexts
- explanatory in admin contexts

---

# 6. Logo and Identity Architecture

## 6.1 Logo System

**Proposal**

Logo family should support:

- Full wordmark
- symbol mark
- horizontal lockup
- stacked lockup
- monochrome
- reversed
- small-size app icon
- scanner splash
- co-branded lockup

## 6.2 Symbol Direction

Recommended concept:

- A pass shape
- access boundary
- check/verification cue
- modular grid
- controlled movement

Avoid:

- Generic QR square as the only identity
- padlock clichés
- shield-heavy military symbolism
- event-ticket-only imagery

## 6.3 Logo Safety Rules

- Minimum clear space defined by symbol unit
- No recoloring outside approved tokens
- No stretching
- No placement over low-contrast background
- White-label customer logos must not replace PassOS security notices
- Co-branding hierarchy must be contractual

---

# 7. Color Architecture

## 7.1 Token Layers

```text
Primitive Colors
→ Semantic Colors
→ Component Tokens
→ Theme Tokens
→ White-Label Overrides
```

## 7.2 Primitive Palette

**Proposal**

The exact hex values must be visually tested. The design system should include neutral and accent scales rather than single colors.

### Brand Blue Scale

- Blue 50
- Blue 100
- Blue 200
- Blue 300
- Blue 400
- Blue 500
- Blue 600
- Blue 700
- Blue 800
- Blue 900
- Blue 950

### Neutral Scale

- Neutral 0
- Neutral 25
- Neutral 50
- Neutral 100
- Neutral 200
- Neutral 300
- Neutral 400
- Neutral 500
- Neutral 600
- Neutral 700
- Neutral 800
- Neutral 900
- Neutral 950
- Neutral 1000

### Semantic Scales

- Green
- Red
- Amber
- Cyan
- Purple

## 7.3 Semantic Tokens

| Semantic Role | Purpose |
|---|---|
| `color.action.primary` | Primary action |
| `color.action.secondary` | Secondary action |
| `color.success` | Valid/confirmed |
| `color.danger` | Denied/destructive |
| `color.warning` | Attention/warning |
| `color.review` | Review/escalation |
| `color.info` | Informational |
| `color.offline` | Offline/degraded |
| `color.neutral` | Inactive/archived |
| `color.focus` | Keyboard focus |
| `color.surface` | Main surface |
| `color.surface.subtle` | Secondary background |
| `color.border` | Standard border |
| `color.text.primary` | Main text |
| `color.text.secondary` | Supporting text |
| `color.text.inverse` | Text on dark background |

## 7.4 Status Mapping

| Status | Color | Icon | Shape/Pattern | Text |
|---|---|---|---|---|
| Allow / Active | Green | Check | Solid positive surface | Required |
| Deny / Failed | Red | X/Stop | Solid danger surface | Required |
| Review | Amber/Purple | Eye/Alert | Distinct review panel | Required |
| Warning | Amber | Triangle | Warning stripe/panel | Required |
| Error | Red/Dark neutral | Error symbol | Technical error panel | Required |
| Offline | Cyan/Amber | Cloud-off | Persistent offline banner | Required |
| Archived | Neutral | Archive | Muted surface | Required |

## 7.5 Color Rules

- Never rely on color alone.
- Scanner outcomes use high-contrast full-screen semantic surfaces.
- White-label colors may not redefine semantic meaning.
- Brand primary color must meet contrast requirements.
- Charts must use accessible categorical palettes.
- Dark mode requires independent token validation.

---

# 8. Light and Dark Appearance

## 8.1 Default

**Locked Decision**

- Admin Web and User Web default to light mode.
- Scanner App supports dedicated field modes.
- User Mobile may support system appearance.
- Platform Console may support light and dark after R2.

## 8.2 Scanner Modes

- Standard
- Outdoor High Contrast
- Night / Low Light
- Kiosk/Fixed Device

Scanner mode affects:

- Background
- contrast
- camera frame
- brightness
- sound/haptic
- type size

It must not alter semantic meaning.

## 8.3 Dark Mode Rules

- No simple inversion
- Contrast revalidated
- Status colors adjusted
- Charts retested
- QR remains high contrast
- Shadows replaced with borders where needed

---

# 9. Typography

## 9.1 Typography Goals

- Readable
- modern
- neutral
- bilingual
- compact enough for admin data
- clear in outdoor scanner use
- strong numeric legibility

## 9.2 Font Strategy

**Proposal**

Use a system-compatible Latin and Arabic family pairing with:

- Matching visual weight
- broad language support
- clear numerals
- screen readability
- variable font support where practical

Final fonts require licensing and device validation.

## 9.3 Type Scale

| Token | Use |
|---|---|
| `display.large` | Marketing/hero only |
| `display.medium` | Major landing title |
| `heading.1` | Page title |
| `heading.2` | Section title |
| `heading.3` | Card/dialog title |
| `body.large` | Important instructions |
| `body.medium` | Default body |
| `body.small` | Supporting text |
| `label.large` | Primary buttons |
| `label.medium` | Fields/tabs |
| `label.small` | Metadata |
| `mono.medium` | Codes/references |
| `scanner.outcome` | Allow/Deny/Review |
| `scanner.action` | Confirmation action |

## 9.4 Weight

- Regular
- Medium
- Semibold
- Bold

Avoid very light weights.

## 9.5 Numeric Typography

- Tabular numerals for tables and metrics
- Clear zero/O distinction
- Dates and times localized
- Reference codes may use monospace
- Arabic and Latin numeral display configurable

## 9.6 Line Length

- Body: approximately 45–75 characters
- Admin detail: controlled width
- Scanner: short lines only
- Pass instructions: concise blocks

---

# 10. Arabic Typography and RTL

## 10.1 Arabic Requirements

- Arabic font must support clear diacritics and numerals.
- Line height may differ from Latin.
- Weight mapping must be visually balanced.
- Avoid compressed Arabic UI text.
- Test mixed Arabic and Latin strings.

## 10.2 RTL Layout

- Navigation mirrors
- breadcrumbs mirror
- panel order mirrors where semantic
- charts do not automatically mirror data chronology unless required
- directional icons adapt semantically
- QR remains centered and direction-neutral
- numbers, codes, and email remain readable

## 10.3 Arabic Scanner Copy

Scanner messages must be:

- Short
- direct
- unambiguous
- action-led

Examples:

- مسموح
- مرفوض
- يحتاج مراجعة
- أكّد الدخول
- أكّد الخروج
- التصريح منتهي
- الجهاز غير متصل
- امسح الرمز مرة أخرى

## 10.4 Arabic Content QA

Every release requires:

- Native language review
- truncation check
- mixed-direction check
- form-order check
- status terminology check
- guard field validation

---

# 11. Spacing System

## 11.1 Base Unit

**Locked Decision**

Use a 4-point base spacing system.

## 11.2 Scale

- 0
- 2
- 4
- 8
- 12
- 16
- 20
- 24
- 32
- 40
- 48
- 64
- 80
- 96

## 11.3 Usage

- Tight metadata: 4–8
- form controls: 8–16
- card padding: 16–24
- page sections: 24–48
- mobile safe spacing: 16–24
- scanner primary actions: generous 20–32

---

# 12. Layout Grid

## 12.1 Admin Web

- 12-column responsive grid
- persistent side navigation
- max content width configurable
- dense and comfortable table modes
- sticky context and action bars where useful

## 12.2 User Web

- Mobile-first
- 4-column mobile
- 8-column tablet
- 12-column desktop
- centered pass card
- QR area protected from crowding

## 12.3 Mobile

- 4-column grid
- 16px default side margin
- safe-area aware
- bottom navigation
- full-width primary actions

## 12.4 Scanner

- Single-task full-screen layout
- camera zone
- persistent status bar
- large action area
- minimal navigation

## 12.5 Platform Console

- 12-column dense layout
- resizable panels where needed
- high-density tables
- persistent tenant/customer context

---

# 13. Breakpoints

**Proposal**

| Breakpoint | Range |
|---|---|
| XS | 0–479 |
| SM | 480–767 |
| MD | 768–1023 |
| LG | 1024–1279 |
| XL | 1280–1535 |
| 2XL | 1536+ |

Breakpoints must be validated against real content, not device labels alone.

---

# 14. Shape and Radius

## 14.1 Radius Scale

- 0
- 4
- 8
- 12
- 16
- Full/Pill

## 14.2 Usage

- Inputs/buttons: 8
- cards: 12
- dialogs: 16
- scanner outcome panels: 16 or full screen
- status chips: pill
- QR frame: 12

Avoid excessive rounded softness for high-security/admin contexts.

---

# 15. Elevation and Borders

## 15.1 Elevation Levels

- Level 0: flat
- Level 1: card
- Level 2: sticky/navigation
- Level 3: popover/dropdown
- Level 4: modal/dialog
- Level 5: critical overlay

## 15.2 Rules

- Prefer borders and background layers over heavy shadows.
- Dark mode reduces shadow reliance.
- Scanner uses contrast blocks rather than decorative elevation.
- Focus states must remain visible above elevation.

---

# 16. Iconography

## 16.1 Style

- Simple
- geometric
- consistent stroke
- recognizable at small sizes
- mirrored where semantically directional
- not decorative

## 16.2 Required Icon Families

- Navigation
- identity
- relationships
- pass
- QR
- scan
- gate
- site
- device
- operator
- decision
- movement
- incident
- restriction
- warning
- offline
- sync
- audit
- billing
- support
- privacy
- configuration
- reports

## 16.3 Status Icons

- Allow: check
- Deny: stop/X
- Review: eye/shield-question
- Warning: alert triangle
- Offline: cloud-off
- Expired: clock
- Revoked: slash/ban
- Used: check-circle with history

---

# 17. Motion

## 17.1 Motion Principles

- Functional
- short
- predictable
- reduced-motion compatible
- never blocks access tasks

## 17.2 Durations

- Micro feedback: 100–150 ms
- Standard transition: 150–250 ms
- Modal/sheet: 200–300 ms
- Scanner outcome: immediate
- Success confirmation: 300–600 ms maximum

## 17.3 Scanner Motion

- Camera target pulse minimal
- Decision state immediate
- No celebratory animation
- Reduced-motion option
- Haptic and audio reinforce outcome

## 17.4 Loading Motion

- Skeleton shimmer may be disabled
- spinner only for short unknown waits
- progress bar for known stages
- scanner evaluation has timeout escalation

---

# 18. Sound and Haptics

## 18.1 Scanner Audio

Distinct sounds for:

- Allow
- Deny
- Review
- Error
- Offline warning

## 18.2 Rules

- Audio is supplemental
- volume configurable within policy
- critical sound may not be fully disabled in managed deployments
- sound patterns must be distinct
- no alarm-like sound for ordinary deny

## 18.3 Haptics

- Light success
- strong deny
- patterned review
- error
- configurable for accessibility

---

# 19. Component Architecture

## 19.1 Component Layers

```text
Foundations
→ Primitives
→ Controls
→ Patterns
→ Domain Components
→ Application Templates
```

## 19.2 Primitive Components

- Text
- icon
- divider
- surface
- stack
- grid
- spacer
- image/avatar
- badge
- chip
- tooltip

## 19.3 Control Components

- Button
- icon button
- input
- select
- checkbox
- radio
- switch
- date/time picker
- file upload
- search
- segmented control
- tabs
- pagination

## 19.4 Pattern Components

- App shell
- navigation
- context bar
- object header
- filter bar
- data table
- card
- dialog
- drawer
- toast
- banner
- empty state
- timeline
- stepper
- wizard
- approval panel
- audit panel

## 19.5 Domain Components

- Pass card
- QR presentation
- decision outcome
- scanner camera frame
- access-point selector
- authority scope picker
- policy summary
- device health card
- offline bundle status
- movement timeline
- occupancy indicator
- restriction banner
- incident severity panel
- entitlement meter
- support-session banner

---

# 20. Buttons

## 20.1 Variants

- Primary
- Secondary
- Tertiary
- Ghost
- Destructive
- Critical
- Icon
- Link

## 20.2 Sizes

- Small
- Medium
- Large
- Scanner Large

## 20.3 Rules

- One primary button per task state
- Destructive action visually separated
- Disabled state explains reason when relevant
- Loading state preserves button width
- Icon-only button requires accessible label
- Scanner confirmation button uses full-width large target

---

# 21. Forms

## 21.1 Field Anatomy

- Label
- required/optional
- control
- helper text
- validation
- error
- character/format guidance
- privacy indicator when sensitive

## 21.2 Field Types

- Text
- phone
- email
- number
- date
- time
- date range
- search/select
- multi-select
- hierarchy picker
- file
- photo
- code
- address
- schedule
- rule expression

## 21.3 Form Rules

- Labels always visible
- Placeholder not used as label
- Required fields minimized
- Sensitive fields masked
- Validation inline
- Error summary for long forms
- Draft autosave visible
- Arabic and English field ordering tested

## 21.4 High-Risk Form Pattern

Use:

- Summary
- effect
- reason
- scope
- validity
- approval
- confirmation

---

# 22. Inputs

## 22.1 States

- Default
- hover
- focus
- filled
- disabled
- read-only
- error
- warning
- success
- loading

## 22.2 Focus

Focus ring must:

- Meet contrast
- remain visible on all surfaces
- not depend on browser default alone

## 22.3 Phone Input

- Country code
- local formatting
- Arabic/Latin digits
- validation
- masked display where needed

## 22.4 Date/Time

- Show timezone
- use locale display
- avoid ambiguous date formats
- support quick presets

---

# 23. Selectors and Scope Pickers

## 23.1 Hierarchy Picker

Used for:

- Tenant
- organization
- site
- zone
- access point

Must support:

- Search
- tree
- multi-select
- inherited state
- selected summary
- disabled unauthorized nodes

## 23.2 Authority Scope Picker

Includes:

- Scope hierarchy
- time
- direction
- resource
- module
- delegation
- risk summary

## 23.3 Context Switcher

Persistent and visually distinct from ordinary filters.

---

# 24. Navigation Components

## 24.1 Side Navigation

- Icon + label
- active state
- collapsed state
- section groups
- entitlement/permission-aware
- RTL mirror
- keyboard support

## 24.2 Bottom Navigation

Maximum 5 primary items.

Used for:

- User Mobile
- Admin Mobile

## 24.3 Breadcrumbs

- Show hierarchy
- collapse middle levels on narrow screens
- remain separate from context switcher

## 24.4 Tabs

- Use for views of one object
- do not use for unrelated modules
- maintain URL/deep link
- support overflow

---

# 25. Context Bar

## 25.1 Contents

- Environment
- Tenant
- Organization
- Site
- Access Point
- Timezone
- Support Session
- Offline/Degraded state

## 25.2 Priority

Critical banners take precedence:

1. Security
2. Support session
3. Environment
4. Offline/degraded
5. Subscription warning
6. Informational

## 25.3 Visual Rules

- Persistent
- compact
- color-coded semantically
- no advertising
- visible during high-impact actions

---

# 26. Cards

## 26.1 Types

- Summary
- Action
- Status
- Pass
- Device
- Incident
- KPI
- Help
- Empty state

## 26.2 Rules

- One clear purpose
- avoid nested cards
- clickable area clear
- status visible
- actions separated
- cards not used for large dense data when tables are better

---

# 27. Tables

## 27.1 Table Features

- Sort
- filter
- pagination
- column selection
- density
- row selection
- bulk action
- sticky headers
- export
- saved views

## 27.2 States

- Loading
- empty
- filtered empty
- partial error
- stale
- restricted

## 27.3 Accessibility

- Semantic headers
- keyboard row navigation
- selection announcement
- text alternatives
- responsive fallback

## 27.4 Sensitive Columns

- Masked
- permission-aware
- reveal action if authorized
- export controls

---

# 28. Lists and Mobile Cards

Use mobile cards for:

- Invitations
- passes
- approvals
- incidents
- notifications
- devices

Each card includes:

- Primary label
- status
- context
- time
- one primary action
- overflow actions

---

# 29. Status Components

## 29.1 Badge

Compact object status.

## 29.2 Banner

Page-wide important state.

## 29.3 Alert Panel

Requires user understanding/action.

## 29.4 Scanner Outcome

Full-screen operational state.

## 29.5 Status Rules

- Same semantic meaning across apps
- visitor copy may differ
- guard copy action-led
- admin copy canonical
- platform copy technical/operational

---

# 30. Scanner Field Mode

## 30.1 Scanner Shell

Persistent:

- Access point
- direction
- network
- operator
- battery
- offline bundle

## 30.2 Camera Frame

- High contrast
- clear target zone
- glare-resistant border
- success detection feedback
- torch control where supported

## 30.3 Decision Components

### Allow

- Full green semantic surface
- check icon
- large ALLOW / مسموح
- one confirm action

### Deny

- Full red semantic surface
- stop icon
- DENY / مرفوض
- no ordinary confirmation
- recovery/escalation if allowed

### Review

- High-contrast amber/purple
- REVIEW / يحتاج مراجعة
- supervisor action

### Error

- Distinct technical failure
- no implied decision
- retry/supervisor/reference

## 30.4 Scanner Type Scale

- Outcome: largest
- action: large
- subject: medium
- reason: medium
- metadata: small

## 30.5 Outdoor Mode

- Maximum contrast
- reduced subtle borders
- larger type
- stronger haptics
- minimal animation

## 30.6 Auto-Clear

- Clears identity details after completion
- returns to camera
- configurable delay
- immediate manual dismiss

---

# 31. QR Pass Component

## 31.1 Layout

- Status
- QR
- validity
- location
- instructions
- host/help
- organization branding

## 31.2 QR Rules

- High contrast
- sufficient quiet zone
- no logo obstruction unless tested
- minimum display size
- print support
- brightness control
- no low-contrast white-label override

## 31.3 States

- Active
- not yet valid
- expired
- revoked
- used
- pending
- unavailable

Inactive states replace or visibly disable QR.

---

# 32. Approval Components

## 32.1 Approval Card

- Request
- requester
- scope
- due time
- risk
- history
- approve/reject/escalate

## 32.2 Approval Timeline

Shows:

- Step
- assignee
- status
- decision
- time
- reason

## 32.3 High-Risk Approval

Requires:

- impact summary
- step-up
- second approver
- explicit confirmation

---

# 33. Policy Builder Components

## 33.1 Rule Block

- Condition
- operator
- value
- outcome
- reason

## 33.2 Plain-Language Summary

Always generated and visible.

## 33.3 Simulation Panel

- Input context
- outcome
- matched rules
- unmatched rules
- versions
- warnings

## 33.4 Diff Viewer

- Added
- removed
- changed
- affected scope
- severity

---

# 34. Device Components

## 34.1 Device Health Card

Shows:

- Status
- last seen
- app version
- battery
- network
- sync queue
- bundle age
- assignment
- operator shift

## 34.2 Device Badge States

- Active
- degraded
- offline
- stale
- revoked
- lost
- update required

## 34.3 Device Enrollment Code

- Short-lived
- scannable
- no sensitive tenant data
- clear expiry
- copy/print controls

---

# 35. Incident Components

## 35.1 Severity Scale

- Critical
- High
- Medium
- Low
- Informational

## 35.2 Incident Header

- Severity
- status
- owner
- site
- age
- containment

## 35.3 Evidence Gallery

- Access-controlled
- timestamp
- source
- download restrictions
- redaction support

---

# 36. Restriction Components

## 36.1 Restriction Summary

- Type
- scope
- effect
- validity
- review date
- owner
- approval

## 36.2 Guard Restriction View

Shows only operational instruction.

## 36.3 Admin Warning

Long/permanent restrictions use enhanced warning and review indicators.

---

# 37. Timeline and Audit Components

## 37.1 Timeline

- Chronological
- icon by event type
- actor
- source
- time
- reason
- offline delayed marker

## 37.2 Audit Detail

- Actor
- effective authority
- action
- target
- before/after
- source app
- correlation ID
- reason
- export control

---

# 38. Notification Components

## 38.1 Notification Item

- Category icon
- title
- context
- time
- status
- action

## 38.2 Critical Alert

- Persistent
- acknowledgment
- escalation
- channel status
- no silent dismiss

## 38.3 Toast

Used only for short confirmation.

Critical failures use banner or dialog.

---

# 39. Dialogs, Drawers, and Sheets

## 39.1 Dialog

Use for:

- Confirmation
- focused decision
- small form
- destructive action

## 39.2 Drawer

Use for:

- Detail preview
- filters
- secondary actions
- contextual information

## 39.3 Bottom Sheet

Mobile actions and selection.

## 39.4 Rules

- Focus trapped
- escape/close
- destructive action separated
- unsaved changes handled
- no stacked dialogs

---

# 40. Empty, Loading, and Error Components

## 40.1 Empty State

- Illustration/icon optional
- explanation
- action
- help
- no blame

## 40.2 Loading

- Skeleton
- progress
- queued
- evaluating

## 40.3 Error

- Category
- message
- action
- reference
- retry safety

## 40.4 Restricted

- No access
- owner/contact
- no sensitive existence leak

## 40.5 Entitlement

Shown only to commercial roles.

---

# 41. Data Visualization

## 41.1 Chart Principles

- Question-led
- accessible
- labeled
- source-linked
- no 3D
- no decorative gradients
- definitions visible
- freshness visible

## 41.2 Standard Charts

- Line
- bar
- stacked bar
- area
- scatter
- histogram
- table
- KPI card
- funnel
- timeline
- heatmap
- occupancy gauge with caution

## 41.3 Avoid

- Pie charts with many categories
- Red/green-only comparison
- Misleading truncated axes
- Occupancy presented as exact when confidence is degraded

## 41.4 Decision Palette

Charts must use semantic palette carefully.

Denied/allowed colors remain consistent where applicable.

## 41.5 Metric Card

Includes:

- Metric
- value
- period
- comparison
- definition
- freshness
- confidence
- drill-down

---

# 42. Maps and Spatial Views

**Future/Conditional**

When used:

- Show sites and access points
- avoid precise sensitive identity location
- distinguish operational map from navigation map
- support RTL labels
- accessible list alternative
- no map-only interaction

---

# 43. White-Label Architecture

## 43.1 Token Classes

White-label customers MAY override:

- Brand primary
- brand secondary
- logo
- organization name
- approved typography family
- imagery
- email identity
- domain
- terminology

They MUST NOT override:

- Semantic success/danger meaning
- focus visibility
- minimum contrast
- critical security banners
- scanner outcome distinction
- PassOS platform internal canonical labels
- audit semantics
- legal/security mandatory content

## 43.2 White-Label Levels

### Level 0 — Standard

PassOS branding.

### Level 1 — Co-Branded

Customer logo and selected colors.

### Level 2 — Tenant Branded

Customer identity, terminology, domain, communication templates.

### Level 3 — Advanced

Expanded brand tokens and support identity.

### Level 4 — Dedicated

Separate binaries/environment under enterprise governance.

## 43.3 Theme Validation

Every theme must pass:

- Contrast
- QR readability
- scanner outcomes
- dark/light
- Arabic
- email rendering
- print
- mobile
- status semantics

## 43.4 Theme Fallback

If customer theme fails validation, PassOS safe tokens apply.

---

# 44. Design Tokens

## 44.1 Token Naming

```text
category.role.state.variant
```

Examples:

- `color.background.surface.default`
- `color.text.primary.default`
- `color.status.success.surface`
- `space.layout.section`
- `radius.control.medium`
- `font.body.medium`
- `motion.duration.fast`

## 44.2 Token Categories

- Color
- typography
- spacing
- size
- radius
- border
- elevation
- opacity
- motion
- z-index
- breakpoint
- icon
- sound
- haptic

## 44.3 Token Distribution

Tokens should be exportable to:

- Web CSS variables
- mobile theme objects
- native resources
- email styles
- Figma variables
- documentation

## 44.4 Token Versioning

- Semantic version
- changelog
- deprecation period
- migration guide
- automated visual regression

---

# 45. Component States

Every interactive component must define:

- Default
- hover
- active/pressed
- focus
- selected
- disabled
- loading
- error
- warning
- success
- read-only
- offline where applicable

No component ships with undefined state behavior.

---

# 46. Accessibility Standards

## 46.1 Target

**Locked Decision**

Target WCAG 2.2 AA for web experiences.

## 46.2 Contrast

- Standard text: AA
- large text: AA
- focus indicators: clearly visible
- scanner field mode: higher practical contrast target

## 46.3 Touch Targets

- Mobile primary targets: at least approximately 44×44 CSS pixels
- Scanner primary actions: larger where possible
- Spacing prevents accidental activation

## 46.4 Keyboard

- Full Admin Web and Platform Console keyboard use
- logical tab order
- no keyboard traps
- visible focus
- shortcuts documented

## 46.5 Screen Reader

- Status announced
- form errors linked
- dialogs labeled
- tables structured
- scanner outcome announced
- progress updates polite/assertive as appropriate

## 46.6 Reduced Motion

Respect system setting.

## 46.7 Color Vision

Status never depends on hue alone.

---

# 47. Responsive Rules

## 47.1 Admin Web

- Side navigation collapses
- tables adapt
- primary action remains visible
- context bar compresses
- complex builders may require desktop minimum

## 47.2 User Web

- QR remains prominent
- instructions stack
- no horizontal scrolling
- fullscreen pass available

## 47.3 Scanner

- Portrait first
- landscape for fixed devices
- safe areas
- camera viewport adaptive

## 47.4 Platform Console

- Desktop first
- mobile limited for urgent review
- dense tables preserve readability

---

# 48. Print and Export Design

## 48.1 Printed Pass

Must include:

- Organization
- status/validity
- QR
- manual reference if allowed
- date/time
- site/gate
- instructions
- privacy note
- print timestamp

## 48.2 Reports

- Title
- context
- filters
- date range
- generated time
- data freshness
- page numbers
- confidentiality
- metric definitions where needed

## 48.3 Sensitive Export

Watermark or metadata MAY include:

- User
- time
- tenant
- export reference

---

# 49. Email and Notification Templates

## 49.1 Email Structure

- Brand header
- clear title
- primary action
- key details
- support
- privacy/legal
- safe fallback link text

## 49.2 SMS/WhatsApp

- Short
- action-first
- no excessive sensitive data
- verified link domain
- expiration where needed

## 49.3 Push

- Minimal sensitive content
- opens correct deep link
- critical classification

---

# 50. Content Design Rules

## 50.1 Tone by Audience

### Visitor

Simple and reassuring.

### Host

Clear and task-focused.

### Guard

Short and operational.

### Admin

Precise and explanatory.

### Platform Operator

Technical and controlled.

## 50.2 Button Labels

Use verbs:

- Invite visitor
- Confirm entry
- Revoke pass
- Publish policy
- Start support session

Avoid:

- Submit
- OK
- Yes
- Continue

when a specific action can be named.

## 50.3 Error Copy

Do not blame the user.

## 50.4 Sensitive Reasons

Guard/visitor text may be generalized while admin receives authorized detail.

---

# 51. Component Inventory

## 51.1 Foundations

- Color
- type
- spacing
- grid
- radius
- elevation
- motion
- icon
- sound
- haptic

## 51.2 Basic Components

- Button
- link
- input
- select
- checkbox
- radio
- switch
- badge
- avatar
- chip
- tooltip
- divider
- progress

## 51.3 Navigation

- Side nav
- top bar
- bottom nav
- breadcrumb
- tabs
- context switcher
- stepper

## 51.4 Data

- Table
- card list
- KPI card
- chart
- timeline
- audit log
- filter bar
- saved view

## 51.5 Feedback

- Toast
- banner
- alert
- empty state
- error state
- loading
- dialog
- drawer
- bottom sheet

## 51.6 Domain

- QR pass
- scanner frame
- decision outcome
- pass status
- authority picker
- policy builder
- device health
- offline status
- movement card
- occupancy indicator
- incident panel
- restriction panel
- entitlement meter
- support banner

---

# 52. Figma and Library Governance

## 52.1 Suggested Library Structure

```text
00 Foundations
01 Tokens
02 Primitives
03 Controls
04 Navigation
05 Data Display
06 Feedback
07 Domain Components
08 Templates
09 Application Patterns
10 White Label
11 Documentation
```

## 52.2 Component Rules

- Variants instead of duplicated components
- documented props
- accessibility notes
- responsive behavior
- Arabic example
- usage and misuse
- release status
- code parity status

## 52.3 Design-to-Code Parity

Every production component should track:

- Figma version
- code version
- token version
- supported platforms
- QA status

---

# 53. Visual QA

## 53.1 Required Checks

- Pixel consistency
- token use
- contrast
- RTL
- responsive
- truncation
- focus
- status
- scanner outdoor mode
- dark mode where enabled
- white-label theme
- print

## 53.2 Automated Checks

- Visual regression
- contrast linting
- token linting
- screenshot comparison
- RTL snapshots
- component-state coverage

## 53.3 Manual Checks

- Real devices
- sunlight
- low light
- Arabic
- screen reader
- keyboard
- high text scale
- color-vision simulation

---

# 54. Design System Release Process

```text
Request
→ Design Review
→ Accessibility Review
→ Arabic Review
→ Security/Privacy Review if Relevant
→ Component Design
→ Prototype
→ Code Implementation
→ QA
→ Documentation
→ Release
→ Adoption Review
```

## 54.1 Versioning

- Major: breaking visual/component changes
- Minor: new components or tokens
- Patch: fixes

## 54.2 Deprecation

- Mark deprecated
- replacement guidance
- migration period
- removal version

---

# 55. Business Rules

1. Semantic status meaning cannot be white-labeled.
2. Scanner outcomes must be multimodal.
3. Arabic and English receive equal design coverage.
4. QR readability takes priority over decoration.
5. Critical actions cannot resemble ordinary actions.
6. Visitors see low-density layouts.
7. Guards see action-first layouts.
8. Admins see structured data and history.
9. Platform operators may use higher density.
10. No component fork per customer.
11. Published tokens are versioned.
12. White-label themes require validation.
13. Focus states remain visible.
14. No status relies on color alone.
15. Sensitive data is masked by default.
16. Offline and environment states are persistent.
17. Support sessions use a visible banner.
18. Dark mode is independently designed.
19. Motion is optional and functional.
20. Every component defines all interaction states.
21. Reports show data freshness.
22. Charts remain interpretable in grayscale.
23. Button labels use explicit verbs.
24. Destructive actions are separated.
25. Scanner screens auto-clear sensitive data.
26. Print passes retain validity and privacy context.
27. Visual style must not imply that QR alone grants access.
28. Canonical object distinctions remain visible in admin contexts.
29. Component libraries and code remain synchronized.
30. Accessibility violations block release of critical flows.

---

# 56. Security Considerations

- QR must remain unobstructed.
- Credential values are not displayed outside pass contexts.
- Sensitive screenshots may be restricted.
- Support-session banners cannot be themed away.
- Environment labels cannot be hidden.
- Destructive actions require clear separation.
- Device-revoked state is blocking and unmistakable.
- White-label domains and email must preserve verified identity.
- Error messages do not expose internals.
- Audit components are read-only for ordinary users.

---

# 57. UX Considerations

- Scanner buttons require field testing.
- Arabic weight and spacing require native review.
- Long customer terminology may break layouts and must be tested.
- High-density tables require comfortable mode.
- User pass must remain useful on small/old devices.
- QR brightness controls require platform-specific behavior.
- Color palette requires sunlight and low-light testing.
- White-label brand conflicts must fall back safely.
- Mobile bottom navigation must stay within five items.
- Critical banners should not create banner overload.

---

# 58. Technical Notes

- Tokens should be platform-neutral.
- CSS custom properties recommended for web.
- Mobile tokens should map to native theme objects.
- QR rendering must use deterministic sizing and quiet-zone rules.
- Sound/haptic APIs differ by platform.
- Typography fallback stacks require testing.
- Email CSS has limited support and needs a subset.
- Print styles must be separately defined.
- Charts should use accessible library primitives.
- Component telemetry must avoid sensitive data.
- Theme changes should not require recompilation for ordinary tenant branding where possible.

---

# 59. Testing Notes

Test:

- All component states
- scanner outcomes
- QR readability
- contrast
- keyboard
- screen reader
- text scaling
- Arabic
- RTL
- white label
- dark mode
- print
- email
- mobile safe areas
- outdoor/low-light scanner mode
- reduced motion
- offline banners
- support-session banners
- environment labels

---

# 60. Future Considerations

**Future Enhancement**

- Additional language scripts
- Voice UI tokens
- kiosk theme
- wearable theme
- accessibility personalization
- AI-assisted theme validation
- design-token marketplace
- partner extension library
- animated movement visualization
- spatial/AR access guidance
- biometric capture patterns where lawful
- advanced map design
- regional visual themes without semantic drift

---

# 61. Phase 8 Exit Criteria

Phase 8 is complete because:

- Brand foundations are defined.
- Color architecture and semantic status system are defined.
- Typography and Arabic typography are defined.
- Spacing, grid, breakpoints, radius, elevation, iconography, motion, sound, and haptics are defined.
- Component architecture is defined.
- Forms, navigation, tables, cards, feedback, and domain components are defined.
- Scanner field mode and QR pass components are defined.
- Data visualization standards are defined.
- White-label token architecture is defined.
- Accessibility requirements are defined.
- Responsive and print behavior are defined.
- Design-token and Figma governance are defined.
- Visual QA and release process are defined.
- Phase 9 has sufficient input for screen inventory.

---

# 62. Phase 9 Input Contract

Phase 9 Screen Inventory MUST translate this design system, UX, IA, and PRD into:

- Complete screen list
- application
- route
- persona
- purpose
- entry point
- data requirements
- primary action
- secondary actions
- states
- permissions
- entitlement
- responsive variants
- Arabic/English requirements
- analytics events
- acceptance criteria
- release assignment

Phase 9 MUST include every happy path, edge case, error state, empty state, offline state, approval state, and administrative object view required for production.

---

# 63. Change Log

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-07-14 | Created complete PassOS Design System covering brand, tokens, typography, color, components, scanner field mode, accessibility, Arabic/RTL, white label, visualization, governance, and QA | PassOS Product Brain |

---

# 64. Version History

| Version | Status | Phase | Notes |
|---|---|---|---|
| 1.0 | Active Design System Baseline | Phase 8 | Governs screen design, component library, implementation, visual QA, white label, and documentation |

---

# 65. Final Design System Baseline

**Locked Decision**

PassOS uses one token-driven design system across all six applications.

The visual language must communicate trust, control, clarity, and operational readiness without becoming visually heavy or surveillance-oriented.

The Scanner App uses a dedicated field mode with full-screen, multimodal outcomes:

```text
ALLOW
DENY
REVIEW
WARNING
ERROR
OFFLINE
```

Each state is communicated through text, icon, shape, color, sound, and haptic feedback where supported.

The accountless pass prioritizes status, QR readability, validity, location, and recovery.

Admin Web and Platform Console prioritize context, structured data, authority, history, and controlled high-impact actions.

Arabic and English are equal design targets. RTL is structural. White label may change approved brand tokens but may never redefine semantic status, hide environment/support states, reduce accessibility, or fork the product.

Every component, token, and state is versioned and tested across accessibility, Arabic, responsive behavior, scanner field conditions, print, and white-label themes.

The Design System is now sufficiently defined for Phase 9 — Complete Screen Inventory.
