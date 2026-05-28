"""ReAct agent loop — the core orchestrator.

This is a hand-rolled agent loop (~60 lines of core logic). No LangChain,
no LangGraph. The OpenAI-compatible chutes.ai API makes this straightforward.

The loop accumulates messages and checks each LLM response for tool_calls.
If present, execute them (potentially in parallel) and feed results back.
If not, the response is the final text for this turn.
"""

from __future__ import annotations

import asyncio
import json
import re
from typing import Any

from openai import AsyncOpenAI, APIError, APITimeoutError, RateLimitError

from config import (
    CHUTES_API_KEY,
    CHUTES_BASE_URL,
    MODEL_CHAIN,
    PRIMARY_MODEL,
    LLM_TEMPERATURE,
    LLM_MAX_RETRIES,
    MAX_TOOL_ROUNDS,
)

client = AsyncOpenAI(base_url=CHUTES_BASE_URL, api_key=CHUTES_API_KEY or "missing-api-key")

# ── Tool registry (populated by tools.py) ──────────────────────────
TOOL_REGISTRY: dict[str, Any] = {}


def register_tool(fn):
    """Decorator to register a tool function by name."""
    TOOL_REGISTRY[fn.__name__] = fn
    return fn


# ── Core agent loop ────────────────────────────────────────────────

async def agent_turn(
    messages: list[dict],
    tools: list[dict],
    on_tool_call: Any = None,
) -> str:
    """Run one full agent turn. May involve multiple tool-call rounds.

    Args:
        messages: The full conversation history (mutated in place).
        tools: OpenAI-format tool definitions.
        on_tool_call: Optional async callback(tool_name, args) for UI progress updates.

    Returns:
        The agent's final text response for this turn.
    """
    turn_activity: list[str] = []

    for round_num in range(MAX_TOOL_ROUNDS):
        response = await _llm_call_with_fallback(messages, tools)
        msg = response.choices[0].message

        if not msg.tool_calls:
            content = msg.content or ""
            content = _with_activity_summary(content, turn_activity)
            messages.append({"role": "assistant", "content": content})
            return content

        messages.append(_serialize_assistant_message(msg))

        results = await _execute_tool_calls(msg.tool_calls, on_tool_call)

        for tc, result in zip(msg.tool_calls, results):
            turn_activity.append(
                _summarize_tool_activity(
                    tc.function.name,
                    _parse_tool_args(tc.function.arguments),
                    result,
                )
            )
            messages.append({
                "role": "tool",
                "tool_call_id": tc.id,
                "content": json.dumps(result) if not isinstance(result, str) else result,
            })

    return _with_activity_summary(
        "I've reached my reasoning limit for this turn. Here's what I have so far...",
        turn_activity,
    )


# ── LLM call with model fallback chain ─────────────────────────────

async def _llm_call_with_fallback(messages: list[dict], tools: list[dict]):
    """Try each model in the chain until one succeeds."""
    if not CHUTES_API_KEY:
        raise RuntimeError(
            "CHUTES_API_KEY is not configured. Copy backend/.env.example to "
            "backend/.env and add your local key."
        )

    last_error = None

    for model in MODEL_CHAIN:
        for attempt in range(LLM_MAX_RETRIES):
            try:
                return await client.chat.completions.create(
                    model=model,
                    messages=messages,
                    tools=tools,
                    tool_choice="auto",
                    temperature=LLM_TEMPERATURE,
                )
            except RateLimitError:
                await asyncio.sleep(2**attempt)
            except APITimeoutError:
                await asyncio.sleep(1)
            except APIError as e:
                last_error = e
                if e.status_code in (502, 503, 529):
                    break  # model congested, try next
                raise

    raise RuntimeError(f"All models exhausted. Last error: {last_error}")


# ── Tool execution ─────────────────────────────────────────────────

async def _execute_tool_calls(tool_calls, on_tool_call=None) -> list[Any]:
    """Execute tool calls. Runs all calls in parallel via asyncio.gather."""
    tasks = []

    for tc in tool_calls:
        name = tc.function.name
        args = json.loads(tc.function.arguments)
        fn = TOOL_REGISTRY.get(name)

        if fn is None:
            tasks.append(_make_error_result(f"Unknown tool: {name}"))
            continue

        if on_tool_call:
            asyncio.create_task(on_tool_call(name, args))

        tasks.append(_safe_call(fn, args))

    return await asyncio.gather(*tasks)


async def _safe_call(fn, args: dict) -> Any:
    """Call a tool function, catching exceptions into error dicts."""
    try:
        return await fn(**args)
    except Exception as e:
        return {"error": str(e), "tool": fn.__name__}


async def _make_error_result(msg: str) -> dict:
    return {"error": msg}


# ── Phase detection (for frontend progress display) ────────────────

def detect_phase(messages: list[dict]) -> str:
    """Infer the current conversation phase from tool usage history."""
    tool_names_used = set()
    for msg in messages:
        if isinstance(msg, dict) and msg.get("role") == "assistant":
            tool_calls = msg.get("tool_calls", [])
            if isinstance(tool_calls, list):
                for tc in tool_calls:
                    if isinstance(tc, dict):
                        func = tc.get("function", {})
                        tool_names_used.add(func.get("name", ""))

    if "generate_report" in tool_names_used:
        return "deliver"
    if "optimize_budget" in tool_names_used:
        return "search"
    if "search_products" in tool_names_used:
        return "search"
    if "generate_starter_kit" in tool_names_used:
        return "plan"
    return "discover"


# ── Helpers ────────────────────────────────────────────────────────

def _serialize_assistant_message(msg) -> dict:
    """Serialize an OpenAI assistant message with tool calls to a dict."""
    result = {"role": "assistant", "content": msg.content or ""}
    if msg.tool_calls:
        result["tool_calls"] = [
            {
                "id": tc.id,
                "type": "function",
                "function": {
                    "name": tc.function.name,
                    "arguments": tc.function.arguments,
                },
            }
            for tc in msg.tool_calls
        ]
    return result


def _parse_tool_args(raw_args: str) -> dict:
    try:
        return json.loads(raw_args or "{}")
    except json.JSONDecodeError:
        return {}


def _with_activity_summary(content: str, activity: list[str]) -> str:
    visible_activity = [item for item in activity if item]
    if not visible_activity:
        return content

    visible_limit = 20
    bullets = "\n".join(f"- {item}" for item in visible_activity[:visible_limit])
    hidden_count = len(visible_activity) - visible_limit
    if hidden_count > 0:
        bullets += f"\n- Plus {hidden_count} more parallel checks."

    return (
        "### What I checked this turn\n"
        f"{bullets}\n\n"
        "### Result\n"
        f"{content}"
    )


def _summarize_tool_activity(tool_name: str, args: dict, result: Any) -> str:
    if isinstance(result, str):
        return f"Ran `{tool_name}` and received a text result."

    if not isinstance(result, dict):
        return f"Ran `{tool_name}` and received a structured result."

    if result.get("error"):
        return f"Ran `{tool_name}`, but it returned an error: {result.get('error')}"

    if tool_name == "generate_starter_kit":
        items = result.get("items", [])
        rules = result.get("compatibility_rules", [])
        places = result.get("places_to_search", [])
        hobby = result.get("hobby_summary", {}).get("name") or args.get("hobby", "the hobby")
        categories = _count_by_key(items, "category")
        return (
            f"Designed a starter-kit plan for **{hobby}** with {len(items)} items "
            f"({_format_counts(categories)}), {len(rules)} compatibility checks, "
            f"and {len(places)} local-place search topics."
        )

    if tool_name == "search_products":
        products = result.get("products", [])
        sources = _unique_nonempty(p.get("source", "") for p in products)
        top_titles = _top_titles(products)
        query = result.get("query") or args.get("query", "product search")
        source_text = f" across {', '.join(sources[:3])}" if sources else ""
        title_text = f" Top matches: {top_titles}." if top_titles else ""
        return (
            f"Searched Malaysian marketplaces for `{query}` and found "
            f"{len(products)} candidate result(s){source_text}.{title_text}"
        )

    if tool_name == "search_places":
        places = result.get("places", [])
        sources = _unique_nonempty(p.get("source", "") for p in places)
        query = result.get("query") or args.get("query", "local places")
        place_type = result.get("type") or args.get("place_type", "place")
        source_text = f" from {', '.join(sources[:3])}" if sources else ""
        title_text = f" Examples: {_top_titles(places, key='name')}." if places else ""
        return (
            f"Looked for nearby **{place_type}** options using `{query}` and found "
            f"{len(places)} result(s){source_text}.{title_text}"
        )

    if tool_name == "optimize_budget":
        selected = result.get("items_selected", len(result.get("selected", [])))
        excluded = result.get("items_excluded", len(result.get("excluded", [])))
        total = result.get("grand_total_myr", result.get("total_cost_myr"))
        remaining = result.get("remaining_myr")
        return (
            f"Reran the budget allocation: selected {selected} item(s), excluded "
            f"{excluded} item(s), total {total} MYR, remaining {remaining} MYR."
        )

    if tool_name == "generate_report":
        return (
            f"Generated the proposal document with {result.get('total_items', 0)} item(s) "
            f"and total cost {result.get('total_cost_myr', 'N/A')} MYR."
        )

    return f"Ran `{tool_name}` and added its structured result to the answer context."


def _count_by_key(items: list[dict], key: str) -> dict[str, int]:
    counts: dict[str, int] = {}
    for item in items:
        value = str(item.get(key, "unknown"))
        counts[value] = counts.get(value, 0) + 1
    return counts


def _format_counts(counts: dict[str, int]) -> str:
    if not counts:
        return "no categories"
    return ", ".join(f"{count} {name.replace('_', ' ')}" for name, count in counts.items())


def _unique_nonempty(values) -> list[str]:
    seen = set()
    result = []
    for value in values:
        clean = str(value).strip()
        if clean and clean not in seen:
            seen.add(clean)
            result.append(clean)
    return result


def _top_titles(items: list[dict], key: str = "title", limit: int = 2) -> str:
    titles = _unique_nonempty(item.get(key, "") for item in items)
    return "; ".join(titles[:limit])
