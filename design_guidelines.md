# Design Guidelines — AI Voice Agent Platform (MGX.dev)

## Design Approach

**Reference-Based**: Drawing from Rounded, Linear, and Notion's design systems — clean, professional B2B SaaS aesthetic with emphasis on data clarity and workflow efficiency.

## Core Design Principles

1. **Professional Minimalism**: Clean, uncluttered interfaces that prioritize functionality
2. **Data Clarity**: Information hierarchy that makes complex data scannable
3. **Workflow Focus**: Interface supports building and managing agents efficiently
4. **Spatial Efficiency**: Smart use of space for dense information without feeling cramped

## Layout System

### Primary Structure
- **Fixed Sidebar**: 10% width (min 200px, max 240px), full height, contains main navigation
- **Content Area**: 90% width, scrollable, houses all page content
- **Spacing Scale**: Use Tailwind units of 1, 2, 3, 4, 6, 8, 12, 16 for consistent rhythm

### Page Layouts
- **Dashboard/Analytics**: Full-width cards in 2-3 column grids (grid-cols-2 lg:grid-cols-3)
- **List Pages** (Agents, Numbers): Single column with cards/rows, max-w-7xl centered
- **Builder Page**: Full viewport (no max-width), with top navbar + canvas area
- **Settings Pages**: Two-column layout — left tabs navigation (20%), right content (80%)

## Typography

### Font Families
- **Primary**: Inter (Google Fonts) — body text, UI elements, data
- **Monospace**: JetBrains Mono (Google Fonts) — IDs, numbers, technical data

### Type Scale
- **Hero/Page Titles**: text-3xl font-semibold (30px)
- **Section Headers**: text-xl font-semibold (20px)
- **Card Titles**: text-lg font-medium (18px)
- **Body Text**: text-sm (14px) — primary interface text
- **Labels/Metadata**: text-xs text-gray-600 (12px)
- **Monospace Data**: text-xs font-mono (IDs, costs, durations)

## Component Library

### Navigation Sidebar
- Full height, subtle border-right
- Logo/brand at top (h-16)
- Navigation items: py-2 px-4, hover state with subtle background
- Active state: left border accent + background tint
- Balance display at bottom

### Top Navbar (Builder Page)
- Height: h-14, border-bottom
- Left: Back button + Agent name (text-lg font-semibold)
- Center: Status badge + Cost/minute display
- Right: "Test Agent" (secondary) + "Deploy" (primary) buttons

### Cards
- **Agent Cards**: p-6, rounded-lg, border, hover:shadow-md transition
  - Header: Name (text-lg) + Status badge
  - Body: 2-column grid — Calls count, Cost/min
  - Footer: View/Edit action
- **Metric Cards**: p-4, smaller, focused on single stat
  - Large number (text-2xl font-bold)
  - Label below (text-xs)

### Data Tables
- Striped rows (odd:bg-gray-50)
- Header: bg-gray-100, text-xs font-semibold uppercase tracking-wide
- Cell padding: px-4 py-3
- Monospace for numbers/costs

### Visual Node Builder
- **Canvas**: Light dot grid background, zoom controls (bottom-right)
- **Nodes/Bubbles**: 
  - Size: min-w-64, p-4, rounded-xl, border-2, shadow-lg
  - Header: Node type icon + title (text-sm font-semibold)
  - Collapsed: Shows only header
  - Expanded: Reveals tabs (LLM, Script, Tools, Variables, Database)
  - Connection points: Small circles on edges, visible on hover
- **Connections**: Curved bezier lines (2px stroke), arrow heads
- **Add Node Button**: Floating "+" button appears on hover between nodes

### Forms & Inputs
- **Text Inputs**: h-10, px-3, rounded-md, border, focus:ring-2
- **Textareas**: p-3, min-h-32, rounded-md (for scripts/prompts)
- **Select Dropdowns**: Styled like inputs, chevron-down icon
- **Tabs**: Horizontal, border-bottom, active tab has bottom border accent
- **Switches**: Toggle style for boolean options (Interruption on/off)

### Buttons
- **Primary**: px-4 py-2, rounded-md, font-medium, shadow-sm
- **Secondary**: px-4 py-2, rounded-md, border, font-medium
- **Icon Buttons**: p-2, rounded-md, hover:bg-gray-100
- Size variants: sm (h-8), base (h-10), lg (h-11)

### Badges & Status
- **Status Badges**: px-2.5 py-0.5, rounded-full, text-xs font-medium
  - Construction: yellow/amber tones
  - Deployed: green tones
- **Metric Badges**: Similar style for call counts, durations

### Modals & Panels
- **Side Panels**: Slide from right, w-96, for settings/config
- **Modals**: max-w-2xl, centered, p-6, rounded-lg
- **Overlay**: bg-black/30 backdrop-blur-sm

### Data Visualization
- **Charts**: Use simple bar/line charts with clean axes
- **Call Timeline**: Horizontal timeline with duration bars
- **Audio Playback**: Custom player with waveform visualization (can use placeholder)

## Page-Specific Layouts

### Dashboard
- 4-stat overview cards in grid-cols-4
- Activity chart (full-width)
- Recent calls table below
- Sidebar filter for agent selection

### Agent Builder
- Navbar (h-14)
- Canvas (remaining height, overflow-auto)
- Right panel (w-80, slide-in) for node configuration
- Zoom controls (bottom-right, fixed)

### Data Center
- Left sidebar list (w-64): Database names
- Main content: Table editor with infinite columns
- Add column button in header
- Editable cells inline

### Integrations
- Grid layout (grid-cols-3 lg:grid-cols-4)
- Integration cards: Icon, name, "Connect" button
- Connected state: checkmark badge

## Images

No hero images required — this is a B2B SaaS application focused on utility. Use:
- **Icons**: Heroicons for UI elements, integration logos where applicable
- **Empty States**: Simple illustrations for empty lists/tables (keep minimal)
- **Avatars**: User/org avatars in account section (placeholder circles with initials)

## Key Differentiators

- **Node Builder**: Most visually distinctive feature — make it feel fluid and professional
- **Data Density**: Show lots of information clearly without overwhelming
- **Micro-interactions**: Subtle hover states, smooth transitions (200ms)
- **Hierarchy**: Clear visual weight differences between primary/secondary actions