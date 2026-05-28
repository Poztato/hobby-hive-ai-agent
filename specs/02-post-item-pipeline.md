# Module 2: Post-Item List Pipeline — Specification

## Purpose

Take the structured `StarterKit` from Module 1 and turn it into a **real, purchasable shopping list** — with actual product links, verified prices from Malaysian e-commerce, optimized budget allocation, and a professional proposal document.

---

## Pipeline Overview

```
StarterKit JSON (from Module 1)
    │
    ▼
┌───────────────────────────────────────┐
│  Step 1: PRODUCT SEARCH              │
│  (Tavily — Parallel)                 │
│                                       │
│  For each item: search Shopee/Lazada  │
│  Extract: name, price, URL, rating   │
│                                       │
│  Output: ProductSearchResult[] JSON  │
└───────────────┬───────────────────────┘
                │
                ▼
┌───────────────────────────────────────┐
│  Step 2: RANKING & BUDGET            │
│  OPTIMIZATION (Deterministic)        │
│                                       │
│  Greedy allocation: essentials first  │
│  No LLM — mathematically precise     │
│                                       │
│  Output: BillOfMaterials JSON        │
└───────────────┬───────────────────────┘
                │
                ▼
┌───────────────────────────────────────┐
│  Step 3: REVIEW & REPORT             │
│  (Human-in-the-Loop + Jinja2)        │
│                                       │
│  User approves or requests changes   │
│  Generate HTML proposal              │
│                                       │
│  Output: FinalQuotation + HTML       │
└───────────────┬───────────────────────┘
                │
                ▼
        → Module 3 (UI renders report)
```

## How This Maps to the Original 6-Layer Design

| Original Layer | Implementation | Notes |
|---|---|---|
| 1. Preliminary Research (budget split) | Step 1 (inline) | Budget allocation comes from StarterKit |
| 2. Data Extraction | Step 1 (Tavily) | Search returns structured snippets |
| 3. Validation (internal) | Step 1 (inline) | Empty results flagged immediately |
| 4. Review / Reranking | Step 2 (deterministic) | Pure Python math, no LLM |
| 5. User Feedback (HITL) | Step 3 (chat) | User approves/rejects via conversation |
| 6. Report Generation | Step 3 (Jinja2) | Professional HTML template |

---

## Step 1: Product Search

### What It Does

For each item in the StarterKit, search Malaysian e-commerce platforms via Tavily. All searches run **in parallel** using `asyncio.gather`.

### Search Strategy (3-Level Fallback)

Each item goes through progressively broader search strategies:

| Level | Query Pattern | Domain Filter | When Used |
|---|---|---|---|
| 1. Domain-restricted | `"{search_query} shopee.com.my OR lazada.com.my"` | `shopee.com.my`, `lazada.com.my` | Always tried first |
| 2. Broad Malaysian | `"{search_query} buy online Malaysia MYR"` | None | If Level 1 returns 0 results |
| 3. Generic | `"{search_query} buy online price"` | None | If Level 2 returns 0 results |

### Parallel Execution

The system prompt instructs the LLM to call `search_products` for ALL items in a single response (multiple tool calls). The agent loop runs them concurrently:

```python
# The LLM emits 6 tool calls in one response
# execute_tool_calls runs them all via asyncio.gather
results = await asyncio.gather(
    search_products("oil paint set beginner Malaysia", "item_001", "essential"),
    search_products("oil painting brushes set Malaysia", "item_002", "essential"),
    search_products("canvas 30x40cm Malaysia", "item_003", "essential"),
    search_products("table easel Malaysia", "item_004", "recommended"),
    search_products("linseed oil painting Malaysia", "item_005", "recommended"),
    search_products("palette knife painting Malaysia", "item_006", "nice_to_have"),
)
```

### Tavily Budget Math

| Metric | Value |
|---|---|
| Free tier | 1,000 searches/month |
| Searches per item | 1-2 (fallback) |
| Items per session | 5-8 |
| Searches per session | ~8-12 |
| Sessions before exhaustion | ~80-100 |
| Sufficient for hackathon? | Yes |

### Output per Item

```json
{
  "item_id": "item_001",
  "query": "oil paint set beginner Malaysia",
  "category": "essential",
  "products": [
    {
      "title": "Winsor & Newton Winton Oil Paint Set 10x21ml",
      "url": "https://shopee.com.my/...",
      "snippet": "Student-grade oil paints, 10 colors, suitable for beginners...",
      "source": "shopee.com.my"
    }
  ],
  "result_count": 5
}
```

### Price Extraction

Tavily returns snippets, not structured price data. The LLM extracts prices from these snippets when presenting results to the user. This is acceptable because:
- Prices appear in product titles and snippets (e.g., "RM 89.90")
- The LLM is instructed to only use prices it finds in search results, never to invent them
- The `optimize_budget` tool uses the LLM-extracted prices for deterministic math

### Key Implementation

`backend/tools.py` → `search_products()` — Tavily search with 3-level fallback.

---

## Step 2: Ranking & Budget Optimization

### What It Does

**Deterministic Python code** — no LLM involved. This guarantees mathematical precision, which is a key rubric criterion ("without hallucinating numbers").

### Algorithm: Greedy Priority-Based Allocation

```
1. Reserve 5% of budget for shipping buffer
2. Sort all items by: priority (essential > recommended > nice_to_have), then by price (cheapest first)
3. For each item (in priority order):
   a. If top-ranked product fits remaining budget → SELECT it
   b. If not → try cheaper alternatives
   c. If no alternative fits → EXCLUDE it with reason
4. After essentials are allocated, proceed to recommended items
5. After recommended, proceed to nice-to-have items
6. Return: selected items, excluded items, totals
```

### Value Scoring (Future Enhancement)

For v2 (finals round), products within the same item can be ranked by:
```
score = (rating * 0.4) + (price_efficiency * 0.3) + (availability * 0.2) + (match_score * 0.1)
```

For the hackathon prototype, the LLM picks the best product from search results when presenting to the user, and `optimize_budget` does the math.

### Output Schema

```json
{
  "selected": [
    {
      "item_id": "item_001",
      "name": "Winsor & Newton Winton Oil Paint Set",
      "category": "essential",
      "price_myr": 89.90,
      "url": "https://shopee.com.my/...",
      "source": "shopee.com.my"
    }
  ],
  "excluded": [
    {
      "name": "Professional Easel",
      "category": "nice_to_have",
      "price_myr": 250.00,
      "reason": "exceeds_remaining_budget"
    }
  ],
  "total_cost_myr": 350.00,
  "shipping_buffer_myr": 25.00,
  "grand_total_myr": 375.00,
  "remaining_myr": 125.00,
  "utilization_pct": 75.0,
  "items_selected": 5,
  "items_excluded": 1
}
```

### Key Implementation

`backend/tools.py` → `optimize_budget()` — Pure Python, no external calls.

---

## Step 3: Review & Report

### Human-in-the-Loop Review

After optimization, the agent presents results to the user via chat:

```
Agent: Here's your optimized Oil Painting Starter Kit! 🎨

Budget: RM 500 | Total: RM 375 | Remaining: RM 125

Essential Items:
✅ Oil Paint Set (Winsor & Newton) — RM 89.90 [Shopee]
✅ Brush Set (Daler-Rowney) — RM 45.00 [Lazada]
✅ Canvas 30x40cm 3-pack — RM 35.00 [Shopee]

Recommended:
✅ Table Easel — RM 55.00 [Shopee]
✅ Linseed Oil 75ml — RM 15.00 [Lazada]

Excluded (over budget):
❌ Professional Standing Easel — RM 250.00

All items are compatible ✅
Oil brushes work with oil paints. Canvas fits the table easel.

Would you like to approve this selection, or would you like me to make changes?
```

### User Actions

| Action | What Happens |
|---|---|
| "Approve" / "Looks good" | Agent calls `generate_report` |
| "Too expensive" | Agent re-searches with lower price caps |
| "Swap the brushes" | Agent searches for alternative brushes |
| "Add palette knives" | Agent searches for palette knives, re-optimizes |
| "Remove the easel" | Agent removes item, recalculates totals |

### Report Generation

On approval, the `generate_report` tool produces a professional HTML document.

**Primary**: Jinja2 template (`backend/report/template.html`) — polished, printable HTML with:
- Hobby summary at top
- Budget overview with visual progress bar
- Products grouped by priority with prices and buy links
- Places of interest section
- Beginner tips
- Branded footer

**Fallback**: If Jinja2 fails, a markdown fallback generates a text-based report.

### Output Schema

```json
{
  "report_html": "<html>...</html>",
  "total_items": 5,
  "total_cost_myr": 375.00
}
```

### Key Implementation Files

| File | What It Does |
|---|---|
| `backend/tools.py` → `generate_report()` | Renders Jinja2 template |
| `backend/report/template.html` | Professional HTML report template |
| `backend/tools.py` → `_generate_markdown_fallback()` | Text fallback if template fails |

---

## Places Search (Bonus Feature)

In addition to products, Module 2 also searches for nearby hobby-related places:

| Place Type | Example Search | What It Finds |
|---|---|---|
| `class` | "oil painting class beginner Kuala Lumpur" | Art workshops, lessons |
| `store` | "art supply store near Kuala Lumpur" | Physical stores to visit |
| `community` | "oil painting community group Malaysia" | Hobby groups, meetups |
| `workshop` | "oil painting workshop weekend KL" | One-off workshops |

Implementation: `backend/tools.py` → `search_places()` — uses Tavily search, same as product search.

---

## Error Handling

| Scenario | Handling |
|---|---|
| Tavily returns 0 results for an item | Agent tells user honestly, suggests manual search |
| All searches fail (Tavily down) | Agent uses LLM knowledge to suggest general items without links |
| Price not found in snippet | Agent marks price as "N/A" and notes it |
| Budget too tight for essentials | Agent warns user and suggests increasing budget |
| Jinja2 template fails | Markdown fallback generates text report |
| User rejects selection repeatedly | Agent offers to adjust approach or summarize what it found |

---

## Data Flow Summary

```
Module 1 Output                    Module 2 Internal                    Module 2 Output
─────────────────                  ──────────────────                   ─────────────────
StarterKit.items[].search_query → search_products() → ProductSearchResult[]
StarterKit.items[].category     → optimize_budget() → BillOfMaterials
StarterKit.compatibility_rules  → (LLM verification) → CompatibilityCheck
StarterKit.places_to_search     → search_places()   → PlaceOfInterest[]
                                                     → generate_report() → HTML Report
```

All schemas are defined in `backend/schemas.py` using Pydantic.
