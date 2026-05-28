"""Tool implementations for the Hobby Hive agent.

5 tools total:
- generate_starter_kit: LLM + Tavily → produces the item list
- search_products:      Tavily       → finds real products on Malaysian e-commerce
- search_places:        Tavily       → finds nearby classes, stores, communities
- optimize_budget:      Deterministic → mathematically correct budget allocation
- generate_report:      Jinja2       → professional HTML proposal
"""

from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse

from openai import AsyncOpenAI
from tavily import AsyncTavilyClient
from tavily.errors import MissingAPIKeyError

from agent import register_tool, client
from config import (
    PRIMARY_MODEL,
    FALLBACK_MODEL,
    TAVILY_API_KEY,
    SEARCH_DOMAINS,
    SEARCH_MAX_RESULTS,
    SHIPPING_BUFFER_PCT,
)
from prompts import STARTER_KIT_PROMPT, COMPATIBILITY_CHECK_PROMPT

_tavily: AsyncTavilyClient | None = None


def _get_tavily() -> AsyncTavilyClient:
    """Create Tavily lazily so the API can boot without a search key."""
    global _tavily
    if _tavily is None:
        if not TAVILY_API_KEY:
            raise MissingAPIKeyError()
        _tavily = AsyncTavilyClient(api_key=TAVILY_API_KEY)
    return _tavily


# ── Tool 1: Generate Starter Kit ──────────────────────────────────

@register_tool
async def generate_starter_kit(
    hobby: str,
    budget_myr: float,
    experience_level: str,
    location: str = "Malaysia",
) -> dict:
    """Use LLM knowledge + Tavily validation to produce a starter kit."""
    web_context = ""
    try:
        validation = await _get_tavily().search(
            query=f"essential items beginner {hobby} starter kit what to buy",
            max_results=3,
            search_depth="basic",
            include_answer=True,
        )
        web_context = validation.get("answer", "")
    except Exception:
        web_context = "(web validation unavailable — using internal knowledge)"

    essential_budget = int(budget_myr * 0.65)
    prompt = STARTER_KIT_PROMPT.format(
        hobby=hobby,
        budget_myr=budget_myr,
        experience_level=experience_level,
        location=location,
        web_context=web_context,
        essential_budget=essential_budget,
    )

    response = await client.chat.completions.create(
        model=PRIMARY_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.4,
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", content, re.DOTALL)
        if match:
            return json.loads(match.group())
        return {"error": "Failed to parse starter kit", "raw": content[:500]}


# ── Tool 2: Search Products ───────────────────────────────────────

@register_tool
async def search_products(
    query: str,
    item_id: str,
    item_category: str,
    max_price_myr: float | None = None,
) -> dict:
    """Search Malaysian e-commerce for products via Tavily (multi-fallback)."""
    strategies = [
        {
            "query": f"{query} shopee.com.my OR lazada.com.my",
            "include_domains": SEARCH_DOMAINS,
        },
        {
            "query": f"{query} buy online Malaysia MYR",
        },
        {
            "query": f"{query} buy online price",
        },
    ]

    for strategy in strategies:
        try:
            kwargs = {
                "query": strategy["query"],
                "max_results": SEARCH_MAX_RESULTS,
                "search_depth": "basic",
            }
            if "include_domains" in strategy:
                kwargs["include_domains"] = strategy["include_domains"]

            response = await _get_tavily().search(**kwargs)
            results = response.get("results", [])

            if results:
                products = []
                for r in results:
                    products.append({
                        "title": r.get("title", ""),
                        "url": r.get("url", ""),
                        "snippet": r.get("content", "")[:300],
                        "source": _extract_domain(r.get("url", "")),
                    })
                return {
                    "item_id": item_id,
                    "query": query,
                    "category": item_category,
                    "products": products,
                    "result_count": len(products),
                }
        except Exception:
            continue

    return {
        "item_id": item_id,
        "query": query,
        "category": item_category,
        "products": [],
        "result_count": 0,
        "note": "No products found across all search strategies. "
                "The user may need to search manually on Shopee or Lazada.",
    }


# ── Tool 3: Search Places ─────────────────────────────────────────

@register_tool
async def search_places(query: str, place_type: str) -> dict:
    """Search for hobby-related places near user's location."""
    try:
        response = await _get_tavily().search(
            query=query,
            max_results=5,
            search_depth="basic",
        )
        places = []
        for r in response.get("results", []):
            places.append({
                "name": r.get("title", ""),
                "url": r.get("url", ""),
                "snippet": r.get("content", "")[:200],
                "source": _extract_domain(r.get("url", "")),
                "type": place_type,
            })
        return {"query": query, "type": place_type, "places": places}
    except Exception as e:
        return {"query": query, "type": place_type, "places": [], "error": str(e)}


# ── Tool 4: Optimize Budget ───────────────────────────────────────

@register_tool
async def optimize_budget(
    products: list[dict],
    total_budget_myr: float,
) -> dict:
    """Deterministic budget optimizer. No LLM — mathematically precise."""
    PRIORITY_ORDER = {"essential": 0, "recommended": 1, "nice_to_have": 2}

    sorted_items = sorted(
        products,
        key=lambda p: (
            PRIORITY_ORDER.get(p.get("category", "nice_to_have"), 2),
            p.get("price_myr", float("inf")),
        ),
    )

    usable_budget = total_budget_myr * (1 - SHIPPING_BUFFER_PCT)
    selected = []
    excluded = []
    remaining = usable_budget

    for item in sorted_items:
        price = item.get("price_myr", 0)
        if price > 0 and price <= remaining:
            selected.append(item)
            remaining -= price
        else:
            alt_found = False
            for alt in item.get("alternatives", []):
                alt_price = alt.get("price_myr", 0)
                if 0 < alt_price <= remaining:
                    selected.append({**item, **alt, "is_budget_alternative": True})
                    remaining -= alt_price
                    alt_found = True
                    break
            if not alt_found:
                excluded.append({
                    **item,
                    "reason": "exceeds_remaining_budget"
                    if price > remaining
                    else "price_unavailable",
                })

    total_spent = usable_budget - remaining
    shipping_buffer = total_budget_myr * SHIPPING_BUFFER_PCT

    return {
        "selected": selected,
        "excluded": excluded,
        "total_cost_myr": round(total_spent, 2),
        "shipping_buffer_myr": round(shipping_buffer, 2),
        "grand_total_myr": round(total_spent + shipping_buffer, 2),
        "remaining_myr": round(total_budget_myr - total_spent - shipping_buffer, 2),
        "utilization_pct": round((total_spent / total_budget_myr) * 100, 1),
        "items_selected": len(selected),
        "items_excluded": len(excluded),
    }


# ── Tool 5: Generate Report ───────────────────────────────────────

@register_tool
async def generate_report(
    hobby: str,
    optimized_products: list[dict],
    total_cost_myr: float,
    budget_myr: float,
    places: list[dict] | None = None,
    beginner_tips: list[str] | None = None,
) -> dict:
    """Generate a professional HTML report using Jinja2."""
    try:
        from jinja2 import Template

        template_path = Path(__file__).parent / "report" / "template.html"
        template = Template(template_path.read_text())

        html = template.render(
            hobby=hobby,
            products=optimized_products,
            total_cost=total_cost_myr,
            budget=budget_myr,
            remaining=budget_myr - total_cost_myr,
            places=places or [],
            tips=beginner_tips or [],
            generated_at=datetime.now().strftime("%Y-%m-%d %H:%M"),
        )
        return {
            "report_html": html,
            "total_items": len(optimized_products),
            "total_cost_myr": total_cost_myr,
        }
    except Exception as e:
        return _generate_markdown_fallback(
            hobby, optimized_products, total_cost_myr, budget_myr, places, beginner_tips
        )


def _generate_markdown_fallback(
    hobby, products, total_cost, budget, places, tips
) -> dict:
    """Fallback if Jinja2 template fails — generate markdown instead."""
    lines = [
        f"# Your {hobby.title()} Starter Kit",
        "",
        f"**Budget:** RM {budget:.2f} | **Total:** RM {total_cost:.2f} | "
        f"**Remaining:** RM {budget - total_cost:.2f}",
        "",
        "---",
        "",
        "## Shopping List",
        "",
    ]

    by_cat: dict[str, list] = {}
    for p in products:
        cat = p.get("category", "other")
        by_cat.setdefault(cat, []).append(p)

    for cat, label in [
        ("essential", "Must-Have Essentials"),
        ("recommended", "Recommended"),
        ("nice_to_have", "Nice to Have"),
    ]:
        items = by_cat.get(cat, [])
        if not items:
            continue
        lines.append(f"### {label}")
        lines.append("")
        for p in items:
            alt = " *(budget alternative)*" if p.get("is_budget_alternative") else ""
            lines.append(f"- **{p.get('name', 'Item')}** — RM {p.get('price_myr', 'N/A')}{alt}")
            if p.get("url"):
                lines.append(f"  - [Buy here]({p['url']})")
        lines.append("")

    if places:
        lines.append("## Places Near You")
        lines.append("")
        for place in places:
            lines.append(f"- **{place.get('name', '')}** — {place.get('relevance', '')}")
            if place.get("url"):
                lines.append(f"  - [Visit]({place['url']})")
        lines.append("")

    if tips:
        lines.append("## Beginner Tips")
        lines.append("")
        for tip in tips:
            lines.append(f"- {tip}")

    return {
        "report_markdown": "\n".join(lines),
        "total_items": len(products),
        "total_cost_myr": total_cost,
    }


# ── Helpers ────────────────────────────────────────────────────────

def _extract_domain(url: str) -> str:
    try:
        return urlparse(url).netloc
    except Exception:
        return "unknown"
