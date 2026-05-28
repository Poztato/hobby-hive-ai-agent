/**
 * TypeScript types mirroring backend/schemas.py Pydantic models.
 * Keep these in sync if you add fields to the backend schemas.
 */

// ── Phase & Priority Enums ─────────────────────────────────────────

export type Phase = "discover" | "plan" | "search" | "deliver";

export type Priority = "essential" | "recommended" | "nice_to_have";

export type Difficulty = "easy" | "moderate" | "challenging";

export type PlaceType = "store" | "class" | "club" | "community" | "workshop";

// ── Module 1: User Requirements ───────────────────────────────────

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
  experience_level: "complete_beginner" | "some_experience" | "returning";
  additional_notes?: string;
}

// ── Module 1: Starter Kit ─────────────────────────────────────────

export interface HobbyVariant {
  name: string;
  description: string;
  difficulty: Difficulty;
  estimated_cost_myr: { min: number; max: number };
  icon?: string;
}

export interface HobbySummary {
  name: string;
  variant: string;
  description: string;
  difficulty: Difficulty;
  estimated_total_cost_myr?: { min: number; max: number };
}

export interface ItemRequirement {
  id: string;
  name: string;
  category: Priority;
  estimated_price_myr: { min: number; max: number };
  search_query: string;
  specifications: string[];
  compatible_with: string[];
  compatibility_note?: string;
  why_needed: string;
}

// ── Module 2: Products ────────────────────────────────────────────

export interface Product {
  rank?: number;
  product_name: string;
  price_myr: number | null;
  source: string;
  url: string;
  rating?: number;
  review_count?: number;
  availability?: "in_stock" | "limited" | "out_of_stock" | "unknown";
  shipping_estimate?: string;
  why_recommended?: string;
  is_budget_alternative?: boolean;
  // Frontend-only — added when user selects alternatives
  alternatives?: Product[];
  // Mapped from ItemRequirement for display
  category?: Priority;
  name?: string;
  notes?: string;
}

// ── Module 2: Budget ──────────────────────────────────────────────

export interface BudgetSummary {
  total_cost_myr: number;
  shipping_buffer_myr: number;
  grand_total_myr: number;
  budget_myr: number;
  remaining_myr: number;
  utilization_pct: number;
  items_selected: number;
  items_excluded: number;
}

// ── Module 2: Places ──────────────────────────────────────────────

export interface Place {
  name: string;
  type: PlaceType;
  address?: string;
  distance_km?: number;
  rating?: number;
  url?: string;
  relevance: string;
  // Added by frontend from Tavily snippet geolocation (optional enhancement)
  lat?: number;
  lng?: number;
}

// ── WebSocket Protocol ────────────────────────────────────────────

export type WSMessageType = "thinking" | "tool_call" | "message" | "error" | "phase";

export interface WSMessage {
  type: WSMessageType;
  content?: string;
  phase?: Phase;
  tool?: string;
  args?: Record<string, unknown>;
}

// ── Chat Messages (frontend state) ───────────────────────────────

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  phase?: Phase;
  // Rich content the frontend renders as cards instead of raw text
  variants?: HobbyVariant[];
  products?: Product[];
  places?: Place[];
  budget?: BudgetSummary;
  report_html?: string;
  is_loading?: boolean;
}

// ── Progress Tracker (for State 3: Agent Working) ─────────────────

export interface ProgressStep {
  id: string;
  label: string;
  status: "pending" | "in_progress" | "done" | "error";
  detail?: string;
}
