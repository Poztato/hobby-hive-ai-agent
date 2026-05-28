"""Standardized data contracts shared across all modules.

These Pydantic models define the JSON schemas that flow between
Module 1 (Pre-Item), Module 2 (Post-Item), and Module 3 (UI/Report).
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from pydantic import BaseModel, Field


# ── Enums ──────────────────────────────────────────────────────────

class Priority(str, Enum):
    ESSENTIAL = "essential"
    RECOMMENDED = "recommended"
    NICE_TO_HAVE = "nice_to_have"


class Difficulty(str, Enum):
    EASY = "easy"
    MODERATE = "moderate"
    CHALLENGING = "challenging"


class ExperienceLevel(str, Enum):
    COMPLETE_BEGINNER = "complete_beginner"
    SOME_EXPERIENCE = "some_experience"
    RETURNING = "returning"


class Availability(str, Enum):
    IN_STOCK = "in_stock"
    LIMITED = "limited"
    OUT_OF_STOCK = "out_of_stock"
    UNKNOWN = "unknown"


class PlaceType(str, Enum):
    STORE = "store"
    CLASS = "class"
    CLUB = "club"
    COMMUNITY = "community"
    WORKSHOP = "workshop"


# ── Module 1 Output: User Requirements ────────────────────────────

class Location(BaseModel):
    city: str
    state: str | None = None
    country: str = "Malaysia"


class UserRequirements(BaseModel):
    hobby: str
    hobby_variant: str | None = None
    budget_myr: float
    location: Location
    travel_radius_km: float = 15.0
    experience_level: ExperienceLevel = ExperienceLevel.COMPLETE_BEGINNER
    additional_notes: str | None = None


# ── Module 1 Output: Starter Kit ──────────────────────────────────

class PriceRange(BaseModel):
    min: float
    max: float


class ItemRequirement(BaseModel):
    id: str
    name: str
    category: Priority
    estimated_price_myr: PriceRange
    search_query: str
    specifications: list[str] = []
    compatible_with: list[str] = []
    compatibility_note: str | None = None
    why_needed: str


class CompatibilityRule(BaseModel):
    items: list[str]
    rule: str


class BudgetAllocation(BaseModel):
    essentials_pct: int = 65
    recommended_pct: int = 25
    buffer_pct: int = 10


class HobbySummary(BaseModel):
    name: str
    variant: str
    description: str
    difficulty: Difficulty
    estimated_total_cost_myr: PriceRange | None = None


class PlaceToSearch(BaseModel):
    type: PlaceType
    search_query: str
    relevance: str


class StarterKit(BaseModel):
    hobby_summary: HobbySummary
    items: list[ItemRequirement]
    compatibility_rules: list[CompatibilityRule] = []
    budget_allocation: BudgetAllocation = BudgetAllocation()
    places_to_search: list[PlaceToSearch] = []


# ── Module 2 Output: Product Search Results ───────────────────────

class ProductListing(BaseModel):
    rank: int = 0
    product_name: str
    price_myr: float | None = None
    source: str = ""
    url: str = ""
    rating: float | None = None
    review_count: int | None = None
    availability: Availability = Availability.UNKNOWN
    shipping_estimate: str | None = None
    match_score: float | None = None
    why_recommended: str | None = None
    is_budget_alternative: bool = False


class ItemSearchResult(BaseModel):
    item_id: str
    item_name: str
    category: Priority
    products: list[ProductListing] = []
    search_note: str | None = None


# ── Module 2 Output: Budget Optimization ──────────────────────────

class SelectedItem(BaseModel):
    requirement: ItemRequirement
    selected_product: ProductListing
    alternatives: list[ProductListing] = []


class BillOfMaterials(BaseModel):
    items: list[SelectedItem]
    subtotal_myr: float
    estimated_shipping_myr: float = 0.0
    grand_total_myr: float
    budget_myr: float
    remaining_myr: float
    budget_utilization_pct: float


# ── Module 2 Output: Places ───────────────────────────────────────

class PlaceOfInterest(BaseModel):
    name: str
    type: PlaceType
    address: str | None = None
    distance_km: float | None = None
    rating: float | None = None
    url: str | None = None
    relevance: str


# ── Module 2/3 Output: Final Quotation ────────────────────────────

class CompatibilityCheck(BaseModel):
    all_compatible: bool
    notes: list[str] = []


class FinalQuotation(BaseModel):
    title: str
    hobby_summary: HobbySummary
    places_of_interest: list[PlaceOfInterest] = []
    bill_of_materials: BillOfMaterials
    compatibility_check: CompatibilityCheck
    reasoning_summary: str
    beginner_tips: list[str] = []
    generated_at: datetime = Field(default_factory=datetime.now)


# ── API Message Types ─────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str  # "user" | "assistant" | "system"
    content: str


class AgentResponse(BaseModel):
    session_id: str
    response: str
    phase: str  # "discover" | "plan" | "search" | "deliver"


class ChatRequest(BaseModel):
    session_id: str | None = None
    message: str
