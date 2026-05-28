# Module 3: UI Design — Specification

## Purpose

A modern, playful chat-based interface that guides beginners through hobby discovery, presents structured options, shows real-time agent progress, and delivers a professional shopping proposal.

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Framework | Next.js 14+ (App Router) | Server components, API routes, fast |
| Styling | Tailwind CSS + shadcn/ui | Rapid component development, polished look |
| Communication | WebSocket (primary), REST (fallback) | Real-time updates during agent processing |
| Map | react-leaflet + OpenStreetMap tiles | Free, no API key needed |
| Charts | Recharts or native SVG | Budget visualization |
| Icons | Lucide React | Consistent, hobby-themed iconography |

---

## Design System

### Color Palette

```
Primary:     #0d9488 (teal-600)    — trust, freshness, main actions
Secondary:   #f59e0b (amber-500)   — warmth, energy, highlights
Background:  #fafaf9 (stone-50)    — clean warm white
Surface:     #ffffff               — cards, elevated surfaces
Text:        #1c1917 (stone-900)   — primary text
Muted:       #78716c (stone-500)   — secondary text, labels
Success:     #16a34a (green-600)   — compatibility OK, budget remaining
Warning:     #d97706 (amber-600)   — budget warnings
Danger:      #dc2626 (red-600)     — errors, essential badge
```

### Typography

```
Font Family:  Inter (or system sans-serif)
Headings:     font-bold, tracking-tight
Body:         font-normal
Prices:       JetBrains Mono (monospace) — stands out as "data"
```

### Spacing & Shape

```
Corner Radius:  rounded-xl (12px) for cards
                rounded-full for buttons and badges
Shadows:        shadow-sm for cards, shadow-md on hover
Padding:        p-4 for cards, p-6 for sections
Gap:            gap-3 between cards, gap-6 between sections
```

---

## Application States

The UI transitions through 4 states matching the agent's phases. Each state has a distinct layout.

### State 1: Discovery (Chat + Structured Inputs)

**Layout**: Chat messages on left, structured input panel on right (or stacked on mobile).

```
┌─────────────────────────────────────────────────────────────┐
│  Hobby Hive                                    [New Chat]  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  [Bot Avatar]                                               │
│  Hey! I'm your hobby guide. What's something               │
│  you've always wanted to try?                               │
│                                                             │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐          │
│  │🎨 Art   │ │🎸 Music │ │🏋️ Sport │ │🎮 Gaming│          │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘          │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐          │
│  │📷 Photo │ │🧶 Craft │ │🌱 Garden│ │🍳 Cook  │          │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘          │
│                                                             │
│  ┌────────────────────────────────────────────────┐ ┌────┐ │
│  │ Or type anything...                            │ │Send│ │
│  └────────────────────────────────────────────────┘ └────┘ │
└─────────────────────────────────────────────────────────────┘
```

**After hobby is selected**, the structured inputs appear:

```
│  Great choice! Let me help you get started.                 │
│                                                             │
│  ┌─ Your Details ─────────────────────────────────────┐     │
│  │                                                     │     │
│  │  Budget (RM)                                        │     │
│  │  [═══════|══════════════════════════] RM 500         │     │
│  │  RM 50                              RM 10,000       │     │
│  │                                                     │     │
│  │  Location                                           │     │
│  │  [Kuala Lumpur                              ▼]      │     │
│  │                                                     │     │
│  │  Travel Radius                                      │     │
│  │  [═══════|══════] 15 km                             │     │
│  │  1 km            50 km                              │     │
│  │                                                     │     │
│  │                              [Continue →]           │     │
│  └─────────────────────────────────────────────────────┘     │
```

**Components**:
- `HobbyPicker.tsx` — Grid of clickable chip/cards with icons
- `BudgetSlider.tsx` — Slider + numeric input, range RM 50–10,000
- `LocationSelect.tsx` — Dropdown of Malaysian cities (from `config.MALAYSIAN_CITIES`)
- `RadiusSlider.tsx` — Slider for travel distance, 1–50 km

### State 2: Variant Selection (Card Grid)

**Layout**: Agent message + grid of variant cards below.

```
│  [Bot] Painting has several styles! Which sounds            │
│  most interesting?                                          │
│                                                             │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐  │
│  │                 │ │                 │ │                 │  │
│  │  🖌️ Watercolor  │ │  🎨 Oil         │ │  🖼️ Acrylic     │  │
│  │                 │ │                 │ │                 │  │
│  │  Gentle and     │ │  Rich, classic  │ │  Fast-drying,   │  │
│  │  portable.      │ │  textures.      │ │  versatile.     │  │
│  │  Great for      │ │  Blends         │ │  Easy cleanup   │  │
│  │  travel.        │ │  beautifully.   │ │  with water.    │  │
│  │                 │ │                 │ │                 │  │
│  │  ⭐ Easy        │ │  ⭐⭐ Moderate   │ │  ⭐ Easy        │  │
│  │  ~RM 150-400    │ │  ~RM 200-600    │ │  ~RM 100-350    │  │
│  │                 │ │                 │ │                 │  │
│  │   [ Choose ]    │ │   [ Choose ]    │ │   [ Choose ]    │  │
│  └────────────────┘ └────────────────┘ └────────────────┘  │
```

**Component**: `VariantCard.tsx`
- Hobby icon (Lucide icon mapped to hobby type)
- Name (bold)
- Description (2-3 lines)
- Difficulty badge (color-coded: green=Easy, amber=Moderate, red=Challenging)
- Estimated price range
- "Choose" button (teal primary)

### State 3: Agent Working (Progress View)

**Layout**: Step-by-step progress tracker with real-time updates.

```
│                                                             │
│  ┌─ Building Your Starter Kit ───────────────────────┐     │
│  │                                                     │     │
│  │  ✅ Requirements collected                          │     │
│  │  ✅ Starter kit designed (7 items)                  │     │
│  │  🔄 Searching for products... (4/7)                 │     │
│  │     ├─ ✅ Oil paint set — 3 options found           │     │
│  │     ├─ ✅ Brush set — 5 options found               │     │
│  │     ├─ ✅ Canvas pack — 2 options found             │     │
│  │     ├─ 🔄 Easel — searching...                      │     │
│  │     ├─ ⏳ Palette                                   │     │
│  │     ├─ ⏳ Linseed oil                               │     │
│  │     └─ ⏳ Palette knife                             │     │
│  │  ⏳ Budget optimization                             │     │
│  │  ⏳ Compatibility check                             │     │
│  │                                                     │     │
│  └─────────────────────────────────────────────────────┘     │
```

**How it works**: The WebSocket sends `tool_call` events as the agent executes tools. The frontend maps tool names to progress steps:
- `generate_starter_kit` → "Starter kit designed"
- `search_products` → "Searching for products..." (count increments)
- `optimize_budget` → "Budget optimization"
- `generate_report` → "Generating report"

**Component**: `ProgressStepper.tsx`
- Animated transitions between states
- Skeleton loading for pending items
- Real-time count updates for parallel searches

### State 4: Results (Quotation Review)

**Layout**: Multi-section view with budget overview, product cards, places map, and actions.

```
│  ┌─ Budget Overview ─────────────────────────────────┐     │
│  │  Budget: RM 500 │ Total: RM 365 │ Remaining: RM 135│    │
│  │  [████████████████████░░░░░░░░] 73% used            │    │
│  └─────────────────────────────────────────────────────┘     │
│                                                             │
│  ── Must-Have Essentials ────────────────────────────────  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  🎨 Oil Paint Set                          RM 89.90 │   │
│  │  Winsor & Newton Winton Set 10x21ml                 │   │
│  │  ⭐ 4.8 (1,230 reviews) · shopee.com.my             │   │
│  │  [View ↗] [Swap] [Remove]                           │   │
│  │  ▸ 2 alternatives available                         │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  🖌️ Brush Set                               RM 45.00│   │
│  │  Daler-Rowney Simply Oil Brush Set 5pc              │   │
│  │  ⭐ 4.5 (890 reviews) · lazada.com.my               │   │
│  │  [View ↗] [Swap] [Remove]                           │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ── Places Near You ──────────────────────────────────── │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  [═══════ Interactive Map ═══════════════════]       │   │
│  │  │        📍                                 │       │   │
│  │  │   📍        📍                            │       │   │
│  │  │                                           │       │   │
│  └─────────────────────────────────────────────────────┘   │
│  📍 Art Loft Studio (3.2km) — Weekend workshops            │
│  📍 Popular Bookstore (1.1km) — Art supplies               │
│  📍 KL Art Society (5.0km) — Monthly meetups               │
│                                                             │
│  ── Compatibility ✅ ────────────────────────────────────  │
│  All items are compatible. Oil brushes matched with oil     │
│  paints. Canvas (30x40cm) fits table easel capacity.       │
│                                                             │
│  ┌──────────────────────┐ ┌────────────────────────────┐   │
│  │ ✅ Approve & Generate│ │ 🔄 Request Changes          │   │
│  │    Report             │ │                             │   │
│  └──────────────────────┘ └────────────────────────────┘   │
```

**Components**:

| Component | File | Purpose |
|---|---|---|
| `BudgetBar.tsx` | `results/` | Progress bar + budget stats |
| `ProductCard.tsx` | `results/` | Individual product with actions |
| `PlacesMap.tsx` | `results/` | Leaflet map with pins |
| `PlaceCard.tsx` | `results/` | Place details below map |
| `CompatibilityBadge.tsx` | `results/` | Green/red compatibility indicator |

**Product Card Actions**:
- **View** → opens product URL in new tab
- **Swap** → tells agent to find alternatives for this item
- **Remove** → tells agent to remove and recalculate
- **Expand alternatives** → shows other products found for this item

### State 5: Report View

**Layout**: Rendered HTML report in a modal or inline frame, with download button.

```
│  ┌─ Your Starter Kit Report ────────────────────────┐     │
│  │                                                    │     │
│  │  [Rendered HTML from backend/report/template.html] │     │
│  │                                                    │     │
│  │  ┌────────────────────────────────────────────┐    │     │
│  │  │  [Download PDF] [Share Link] [Start Over]  │    │     │
│  │  └────────────────────────────────────────────┘    │     │
│  └────────────────────────────────────────────────────┘     │
```

**Component**: `ReportViewer.tsx` — renders HTML in an iframe or uses `dangerouslySetInnerHTML`.

---

## Component Architecture

```
frontend/
├── app/
│   ├── layout.tsx           # Root layout + Inter font + global styles
│   └── page.tsx             # Main chat page (manages WebSocket + state)
├── components/
│   ├── chat/
│   │   ├── ChatWindow.tsx   # Scrollable message container
│   │   ├── MessageBubble.tsx # Individual message (bot/user styling)
│   │   └── TypingIndicator.tsx
│   ├── intake/
│   │   ├── HobbyPicker.tsx  # Category chip grid
│   │   ├── BudgetSlider.tsx # RM slider + number input
│   │   ├── LocationSelect.tsx # Malaysian cities dropdown
│   │   ├── RadiusSlider.tsx # Travel distance slider
│   │   └── VariantCard.tsx  # Hobby variant selection card
│   ├── results/
│   │   ├── ProductCard.tsx  # Product listing with actions
│   │   ├── BudgetBar.tsx    # Budget utilization progress bar
│   │   ├── PlacesMap.tsx    # Leaflet map with hobby spots
│   │   ├── PlaceCard.tsx    # Place details
│   │   ├── CompatibilityBadge.tsx
│   │   └── ProgressStepper.tsx # Agent progress display
│   └── report/
│       └── ReportViewer.tsx # HTML report display
├── lib/
│   ├── api.ts              # WebSocket client + REST fallback
│   └── types.ts            # TypeScript types matching backend schemas
└── tailwind.config.ts
```

---

## WebSocket Client

```typescript
// frontend/lib/api.ts

type MessageHandler = (data: WSMessage) => void;

interface WSMessage {
  type: "message" | "tool_call" | "thinking" | "error" | "phase";
  content?: string;
  phase?: string;
  tool?: string;
  args?: Record<string, unknown>;
}

export class HobbyHiveClient {
  private ws: WebSocket | null = null;
  private sessionId: string;
  private handlers: MessageHandler[] = [];

  constructor(sessionId?: string) {
    this.sessionId = sessionId || crypto.randomUUID();
  }

  connect(baseUrl: string = "ws://localhost:8000") {
    this.ws = new WebSocket(`${baseUrl}/ws/chat/${this.sessionId}`);

    this.ws.onmessage = (event) => {
      const data: WSMessage = JSON.parse(event.data);
      this.handlers.forEach((h) => h(data));
    };

    this.ws.onerror = () => {
      console.warn("WebSocket error, falling back to REST");
    };
  }

  onMessage(handler: MessageHandler) {
    this.handlers.push(handler);
  }

  send(message: string) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(message);
    } else {
      this.sendRest(message);
    }
  }

  private async sendRest(message: string) {
    const res = await fetch("http://localhost:8000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: this.sessionId,
        message,
      }),
    });
    const data = await res.json();
    this.handlers.forEach((h) =>
      h({ type: "message", content: data.response, phase: data.phase })
    );
  }

  disconnect() {
    this.ws?.close();
  }
}
```

---

## TypeScript Types

```typescript
// frontend/lib/types.ts

export type Phase = "discover" | "plan" | "search" | "deliver";
export type Priority = "essential" | "recommended" | "nice_to_have";
export type Difficulty = "easy" | "moderate" | "challenging";

export interface Location {
  city: string;
  state?: string;
  country: string;
}

export interface UserRequirements {
  hobby: string;
  hobby_variant?: string;
  budget_myr: number;
  location: Location;
  travel_radius_km: number;
  experience_level: string;
}

export interface HobbyVariant {
  name: string;
  description: string;
  difficulty: Difficulty;
  estimated_cost_myr: { min: number; max: number };
  icon?: string;
}

export interface Product {
  name: string;
  price_myr: number | null;
  source: string;
  url: string;
  rating?: number;
  review_count?: number;
  category: Priority;
  notes?: string;
  is_budget_alternative?: boolean;
  alternatives?: Product[];
}

export interface Place {
  name: string;
  type: string;
  address?: string;
  url?: string;
  relevance: string;
  distance_km?: number;
  lat?: number;
  lng?: number;
}

export interface BudgetSummary {
  total_cost_myr: number;
  budget_myr: number;
  remaining_myr: number;
  utilization_pct: number;
  shipping_buffer_myr: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  // Rich content that the frontend can render as cards instead of text
  variants?: HobbyVariant[];
  products?: Product[];
  places?: Place[];
  budget?: BudgetSummary;
  report_html?: string;
}
```

---

## Responsive Design

| Breakpoint | Layout |
|---|---|
| Mobile (<640px) | Single column, stacked cards, map below products |
| Tablet (640-1024px) | Two-column: chat left, inputs right |
| Desktop (>1024px) | Full layout with sidebar for inputs during discovery |

Key mobile considerations:
- Variant cards stack vertically (1 per row)
- Budget sliders work well on touch
- Product cards are full-width
- Map is collapsible

---

## Interaction Patterns

### Chat Input

The chat input bar should support:
- Text input (always available)
- **Structured inputs** injected inline when the agent needs specific data:
  - After hobby selected → budget slider, location dropdown, radius slider appear
  - During variant selection → card grid appears
  - During review → approve/reject buttons appear
- These structured inputs send their values as formatted user messages

### Progress Feedback

During agent processing (State 3), the UI should:
1. Show the `ProgressStepper` component
2. Update step status in real-time via WebSocket `tool_call` events
3. Add a subtle loading animation (pulse or shimmer)
4. Show estimated time remaining (rough: "~30 seconds")

### Error States

| Error | UI Response |
|---|---|
| WebSocket disconnects | Show reconnecting banner, fall back to REST |
| Agent returns error | Show error message in chat with retry button |
| No products found | Show "No results" card with manual search suggestion |
| Model timeout | Show "Taking longer than expected..." with patience message |

---

## Animations (Nice-to-Have)

- **Message appearance**: slide-up + fade-in (150ms)
- **Card selection**: subtle scale (1.02) on hover, border-color change on select
- **Progress steps**: check icon appears with a subtle pop
- **Budget bar**: animated fill width transition (500ms ease)
- **Map pins**: drop-in animation on load

Use Tailwind `transition-all` and `animate-` utilities. No heavy animation library needed.
