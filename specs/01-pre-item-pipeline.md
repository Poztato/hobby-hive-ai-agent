# Module 1: Pre-Item List Pipeline — Specification

## Purpose

Transform a vague user interest ("I want to try painting") into a precise, structured **Starter Kit** — a bill of materials with compatibility rules, priority labels, and search queries ready for Module 2.

---

## Pipeline Overview

```
User Message
    │
    ▼
┌───────────────────────────────────────┐
│  Step 1: SMART INTAKE                 │
│  (Conversational Agent)               │
│                                       │
│  Collects: hobby, variant, budget,    │
│  location, travel radius, experience  │
│                                       │
│  Output: UserRequirements JSON        │
└───────────────┬───────────────────────┘
                │
                ▼
┌───────────────────────────────────────┐
│  Step 2: KIT GENERATION              │
│  (LLM + Tavily Validation)           │
│                                       │
│  Generates: item list, compatibility  │
│  rules, budget allocation, places     │
│                                       │
│  Output: StarterKit JSON             │
└───────────────┬───────────────────────┘
                │
                ▼
        → Module 2 (Post-Item Pipeline)
```

## How This Maps to the Original 5-Layer Design

| Original Layer | Implementation | Notes |
|---|---|---|
| 1. Initial Input | Smart Intake (conversation) | Not a form — natural chat flow |
| 2. Preliminary Validation | Smart Intake (inline) | LLM validates during conversation |
| 3. Variant Selection | Smart Intake (card UI) | Agent presents variants with metadata |
| 4. Secondary Validation | Smart Intake (JSON extraction) | Structured output = implicit validation |
| 5. Research Layer | Kit Generation (LLM + Tavily) | Web-validated starter kit |

The logical flow is identical. The implementation consolidation means fewer failure points and faster iteration.

---

## Step 1: Smart Intake

### What It Does

A conversational agent that naturally collects requirements through 2-4 message exchanges. The system prompt encodes the collection logic — no separate state machine code needed.

### Data Collected

| Field | Type | Required | Source |
|---|---|---|---|
| `hobby` | string | Yes | User's first message |
| `hobby_variant` | string | Yes | Agent presents options, user picks |
| `budget_myr` | number | Yes | User states or picks from slider |
| `experience_level` | enum | Yes | Inferred or asked |
| `location.city` | string | Yes | User states or picks from dropdown |
| `travel_radius_km` | number | No (default 15) | User states or picks from slider |
| `additional_notes` | string | No | Any extra context |

### Variant Selection Logic

When the user names a broad hobby, the agent MUST drill down. Examples:

| User Says | Agent Offers |
|---|---|
| "painting" | Oil, Watercolor, Acrylic, Digital, Gouache |
| "card games" | TCG (Magic/Pokemon), Poker, Strategic (Dominion), Casual |
| "music" | Guitar, Piano/Keyboard, Ukulele, Drums, Violin |
| "photography" | Digital (DSLR/mirrorless), Film, Mobile, Drone |
| "fitness" | Gym/weightlifting, Running, Yoga, Martial arts, Climbing |

For each variant, the agent shows:
- **Name + brief description** (1-2 sentences)
- **Difficulty**: Easy / Moderate / Challenging
- **Estimated startup cost**: RM range

### Output Schema

```json
{
  "hobby": "oil painting",
  "hobby_variant": "oil painting on canvas",
  "budget_myr": 500,
  "location": { "city": "Kuala Lumpur", "state": "Selangor", "country": "Malaysia" },
  "travel_radius_km": 15,
  "experience_level": "complete_beginner",
  "additional_notes": "I want to paint landscapes"
}
```

### Key Implementation File

`backend/prompts.py` — The `SYSTEM_PROMPT` encodes all intake logic. The agent follows phases defined in the prompt.

### Validation Rules (Handled by LLM)

- Budget < RM 10: warn that this may be too low for most hobbies
- Budget > RM 50,000: confirm this is intentional
- Location not in Malaysia: remind this is optimized for Malaysian stores
- Hobby too vague ("something creative"): ask follow-up questions

---

## Step 2: Kit Generation

### What It Does

The `generate_starter_kit` tool is called by the agent after requirements are collected. It uses a two-phase approach:

1. **Tavily search**: Validates what beginners actually need via web forums/guides
2. **LLM generation**: Produces a structured kit using training knowledge + web validation

### How It Works

```python
# Phase 1: Web validation
tavily.search("essential items beginner oil painting starter kit")
# Returns: "Beginners need: paints, brushes, canvas, easel, palette..."

# Phase 2: LLM generates structured kit
client.chat.completions.create(
    model="deepseek-ai/DeepSeek-V3-0324",
    messages=[{"role": "user", "content": STARTER_KIT_PROMPT.format(...)}],
    response_format={"type": "json_object"},
)
```

### Starter Kit Rules

1. **5-8 items total** — not too few (incomplete), not too many (overwhelming for beginners)
2. **Essentials MUST fit within 65% of budget** — leaves room for recommended items and shipping
3. **Every item has a `search_query`** — pre-formatted for Shopee/Lazada search in Module 2
4. **Compatibility rules are explicit** — not just prose, but structured `{items: [...], rule: "..."}` pairs

### Compatibility Examples

| Hobby | Items | Rule |
|---|---|---|
| Oil Painting | paint + brushes | Brushes must be oil-compatible (natural hair or synthetic blend) |
| Oil Painting | canvas + easel | Canvas size must not exceed easel capacity |
| Mech Keyboard | PCB + case | Case form factor must match PCB layout |
| Mech Keyboard | switches + PCB | Switch pin count must be compatible with PCB |
| Guitar | guitar + strings | String gauge must match guitar type (acoustic vs electric) |

### Output Schema

```json
{
  "hobby_summary": {
    "name": "Oil Painting",
    "variant": "Oil painting on canvas",
    "description": "...",
    "difficulty": "moderate",
    "estimated_total_cost_myr": { "min": 200, "max": 600 }
  },
  "items": [
    {
      "id": "item_001",
      "name": "Oil Paint Set (Primary Colors + White)",
      "category": "essential",
      "estimated_price_myr": { "min": 30, "max": 80 },
      "search_query": "oil paint set beginner Malaysia",
      "specifications": ["at least 6 colors", "student grade for beginners"],
      "compatible_with": ["item_002", "item_003"],
      "compatibility_note": "Must use oil-compatible brushes",
      "why_needed": "Core painting medium"
    }
  ],
  "compatibility_rules": [
    { "items": ["item_001", "item_002"], "rule": "..." }
  ],
  "budget_allocation": { "essentials_pct": 65, "recommended_pct": 25, "buffer_pct": 10 },
  "places_to_search": [
    { "type": "class", "search_query": "oil painting class beginner Kuala Lumpur", "relevance": "..." }
  ]
}
```

### Key Implementation Files

| File | What It Does |
|---|---|
| `backend/tools.py` → `generate_starter_kit()` | LLM + Tavily kit generation |
| `backend/prompts.py` → `STARTER_KIT_PROMPT` | Structured prompt for kit JSON |
| `backend/schemas.py` → `StarterKit`, `ItemRequirement` | Pydantic validation |

---

## Error Handling

| Scenario | Handling |
|---|---|
| Tavily search fails | LLM falls back to training knowledge only (still works) |
| LLM returns invalid JSON | Regex extraction fallback (`re.search(r'\{.*\}', content)`) |
| Primary model congested | Fallback chain: DeepSeek-V3 → Qwen3-32B → Llama-3.3-70B |
| User gives very obscure hobby | Agent asks clarifying questions before proceeding |
| Budget too low for hobby | Agent warns honestly and prioritizes absolute essentials |

---

## Tavily API Usage

This module uses **1-2 Tavily searches** per session:
- 1 search for starter kit validation
- 0-1 searches for hobby variant research (optional)

Budget impact: ~2 of the 1,000 monthly free searches.

---

## Handoff to Module 2

The `StarterKit` JSON is the contract between Module 1 and Module 2. Module 2 reads:
- `items[].search_query` — to search for real products
- `items[].category` — to prioritize budget allocation
- `compatibility_rules` — to verify final product selection
- `places_to_search` — to find nearby classes and stores
- `budget_allocation` — to split the budget across categories
