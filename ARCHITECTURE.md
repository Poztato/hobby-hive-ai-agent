# Architecture Notes

Technical reference for developers (human or LLM) building on this codebase.

---

## Module Import Chain

No circular imports. The dependency graph is a clean DAG:

```
main.py
  ├── agent.py          (ReAct loop, TOOL_REGISTRY, OpenAI client)
  │     └── config.py   (API keys, constants)
  ├── tools.py          (tool implementations)
  │     ├── agent.py    (register_tool decorator, client)
  │     ├── config.py
  │     └── prompts.py  (STARTER_KIT_PROMPT, COMPATIBILITY_CHECK_PROMPT)
  ├── prompts.py        (SYSTEM_PROMPT)
  ├── schemas.py        (Pydantic models)
  └── tool_definitions.py (TOOLS list — OpenAI JSON schemas)
```

**Critical boot order in `main.py`**:
```python
import tools  # MUST import before agent_turn is called
              # This triggers all @register_tool decorators,
              # populating agent.TOOL_REGISTRY
```

If `tools` is not imported before the first `agent_turn` call, all tool calls will return `{"error": "Unknown tool: ..."}`.

---

## Tool Registration Pattern

Tools are registered via a decorator that maps function names to the `TOOL_REGISTRY` dict in `agent.py`:

```python
# agent.py
TOOL_REGISTRY: dict[str, Any] = {}

def register_tool(fn):
    TOOL_REGISTRY[fn.__name__] = fn
    return fn

# tools.py
from agent import register_tool

@register_tool
async def search_products(...):
    ...

# Now TOOL_REGISTRY["search_products"] == search_products
```

When the LLM emits a tool call with `function.name = "search_products"`, the agent loop looks it up in `TOOL_REGISTRY` and calls it.

**To add a new tool**:
1. Implement it in `tools.py` with `@register_tool`
2. Add its JSON schema to `tool_definitions.py` → `TOOLS` list
3. Reference it in the system prompt in `prompts.py`

---

## Data Flow (End-to-End)

```
User message (string)
        │
        ▼
main.py WebSocket handler
        │ appends {"role": "user", "content": msg} to messages[]
        ▼
agent.agent_turn(messages, TOOLS)
        │
        ├── [LLM call] → no tool_calls → return text response
        │
        └── [LLM call] → has tool_calls
                │
                ├── execute_tool_calls() → asyncio.gather(*tasks)
                │         │
                │         ├── tools.generate_starter_kit()  → calls chutes.ai + Tavily
                │         ├── tools.search_products() ×N    → calls Tavily (parallel)
                │         ├── tools.optimize_budget()       → pure Python math
                │         ├── tools.search_places()         → calls Tavily
                │         └── tools.generate_report()       → Jinja2 render
                │
                └── append tool results → loop back to LLM
```

---

## WebSocket Message Protocol

All messages from backend → frontend are JSON objects with a `type` field:

| type | When sent | Payload fields |
|------|-----------|----------------|
| `"thinking"` | Agent starts processing a user message | `phase` |
| `"tool_call"` | Agent is executing a specific tool | `tool`, `args` |
| `"message"` | Agent's final text response for a turn | `content`, `phase` |
| `"error"` | Unhandled exception | `content` (error string) |

Frontend to backend: plain UTF-8 string (the user's message text).

---

## Phase Detection

The `detect_phase()` function in `agent.py` reads the conversation history to determine the current phase. It looks for which tool names appear in assistant messages:

| Tools used so far | Phase |
|---|---|
| None | `"discover"` |
| `generate_starter_kit` | `"plan"` |
| `search_products` or `optimize_budget` | `"search"` |
| `generate_report` | `"deliver"` |

This is stateless — recomputed on every call from the message history. No separate state object to keep in sync.

---

## chutes.ai Integration Notes

- Base URL: `https://llm.chutes.ai/v1`
- API keys are loaded from local environment variables only.
- Fully OpenAI SDK compatible — use `openai.AsyncOpenAI(base_url=..., api_key=...)`
- Models are decentralized — a specific model can be congested while others work fine
- The fallback chain in `agent._llm_call_with_fallback()` handles congestion automatically
- Check live models: `GET https://llm.chutes.ai/v1/models`
- Tool calling is supported on DeepSeek-V3-0324 and Qwen3-32B (tested working)

---

## Tavily Integration Notes

- SDK: `pip install tavily-python` → `from tavily import AsyncTavilyClient`
- Free tier: 1,000 searches/month, `search_depth="basic"` costs 1 credit
- `search_depth="advanced"` costs 2 credits — only use for fallback
- `include_domains` filters results to specific websites (e.g., `shopee.com.my`)
- `include_answer=True` returns an AI-synthesized answer in addition to raw results — used in `generate_starter_kit` for web validation
- The 3-level fallback in `search_products()` ensures results are always found

---

## Pydantic Schemas (Data Contracts)

All inter-module data contracts are in `backend/schemas.py`. Key models:

```
UserRequirements    → output of Module 1 intake, input to generate_starter_kit
StarterKit          → output of generate_starter_kit, drives Module 2
ProductListing      → output of search_products for one product
BillOfMaterials     → output of optimize_budget
FinalQuotation      → the complete output sent to Module 3 / frontend
ChatRequest         → REST API request body
AgentResponse       → REST API response body
```

The frontend TypeScript types in `frontend/lib/types.ts` mirror these schemas. Keep them in sync if you add fields.

---

## Budget Optimizer (Mathematical Precision)

The `optimize_budget()` tool is **pure Python** — no LLM involved. This is intentional:

- Budget math must be arithmetically correct (rubric criterion)
- LLMs can hallucinate that numbers "fit" when they don't
- The greedy algorithm is simple, correct, and instant

Algorithm:
1. Reserve `SHIPPING_BUFFER_PCT` (5%) of budget for shipping
2. Sort items: essential → recommended → nice_to_have; within each, cheapest first
3. Greedily select: if top product fits remaining budget → take it; else try alternatives; else exclude
4. Return selected, excluded, and exact totals (rounded to 2 decimal places)

**Never feed the output of `optimize_budget` back into another LLM** for price verification — trust the Python math.

---

## Report Generation

The `generate_report()` tool uses Jinja2 to render `backend/report/template.html`.

If Jinja2 or the template fails, `_generate_markdown_fallback()` generates a plain markdown version.

The frontend should display the report HTML in an iframe or with `dangerouslySetInnerHTML`. The HTML is self-contained (inline CSS, no external dependencies) and is safe to render.

---

## Session Management

Sessions are stored as `dict[str, list[dict]]` in memory (`main.py → sessions`). Each key is a UUID session ID; the value is the full OpenAI-format message list (including the system prompt).

This is intentional for the hackathon:
- Simple, no database setup
- Fast (in-memory)
- Sessions reset on server restart (acceptable for hackathon demo)

For the finals round, replace with Redis: `sessions[session_id] = json.dumps(messages)`.
