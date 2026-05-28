"""OpenAI-format tool definitions for the agent's function calling."""

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "generate_starter_kit",
            "description": (
                "Generate a structured starter kit for a hobby. Returns a JSON list of items "
                "categorized by priority (essential, recommended, nice_to_have), with compatibility "
                "rules and budget allocation. Call this AFTER you know the hobby, variant, budget, "
                "and experience level."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "hobby": {
                        "type": "string",
                        "description": "The specific hobby variant, e.g. 'watercolor painting'",
                    },
                    "budget_myr": {
                        "type": "number",
                        "description": "Total budget in Malaysian Ringgit",
                    },
                    "experience_level": {
                        "type": "string",
                        "enum": ["complete_beginner", "some_experience", "returning"],
                        "description": "User's experience level with this hobby",
                    },
                    "location": {
                        "type": "string",
                        "description": "User's city in Malaysia, e.g. 'Kuala Lumpur'",
                    },
                },
                "required": ["hobby", "budget_myr", "experience_level"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_products",
            "description": (
                "Search for a specific product on Malaysian e-commerce platforms "
                "(Shopee, Lazada). Returns product names, prices in MYR, URLs, and ratings. "
                "Call this once per item in the starter kit. You SHOULD call this for "
                "multiple items simultaneously in a single response."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Product search query, e.g. 'Winsor Newton watercolor set Malaysia'",
                    },
                    "max_price_myr": {
                        "type": "number",
                        "description": "Maximum price filter for this item in MYR",
                    },
                    "item_id": {
                        "type": "string",
                        "description": "The item ID from the starter kit (e.g. 'item_001')",
                    },
                    "item_category": {
                        "type": "string",
                        "enum": ["essential", "recommended", "nice_to_have"],
                        "description": "Priority category of this item",
                    },
                },
                "required": ["query", "item_id", "item_category"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_places",
            "description": (
                "Search for hobby-related places near the user's location in Malaysia. "
                "Returns classes, stores, clubs, and communities. "
                "Call this after the starter kit is approved."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Place search query, e.g. 'oil painting class beginner Kuala Lumpur'",
                    },
                    "place_type": {
                        "type": "string",
                        "enum": ["store", "class", "club", "community", "workshop"],
                        "description": "Type of place to search for",
                    },
                },
                "required": ["query", "place_type"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "optimize_budget",
            "description": (
                "Optimize product selection to fit within the user's total budget. "
                "Prioritizes essential items, then recommended, then nice-to-have. "
                "Returns the optimized selection with total cost and remaining budget. "
                "Call this after all product searches are complete."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "products": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "item_id": {"type": "string"},
                                "name": {"type": "string"},
                                "category": {"type": "string"},
                                "price_myr": {"type": "number"},
                                "url": {"type": "string"},
                                "source": {"type": "string"},
                                "rating": {"type": "number"},
                                "alternatives": {
                                    "type": "array",
                                    "items": {
                                        "type": "object",
                                        "properties": {
                                            "name": {"type": "string"},
                                            "price_myr": {"type": "number"},
                                            "url": {"type": "string"},
                                        },
                                    },
                                },
                            },
                        },
                        "description": "List of products found from search, one per kit item",
                    },
                    "total_budget_myr": {
                        "type": "number",
                        "description": "Total budget in MYR",
                    },
                },
                "required": ["products", "total_budget_myr"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "generate_report",
            "description": (
                "Generate a professional Starter Kit Proposal as an HTML report. "
                "Includes hobby overview, itemized products with links, budget breakdown, "
                "compatibility notes, places of interest, and beginner tips. "
                "Call this as the final step after the user approves the selection."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "hobby": {"type": "string"},
                    "optimized_products": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "name": {"type": "string"},
                                "price_myr": {"type": "number"},
                                "category": {"type": "string"},
                                "url": {"type": "string"},
                                "source": {"type": "string"},
                                "notes": {"type": "string"},
                            },
                        },
                    },
                    "total_cost_myr": {"type": "number"},
                    "budget_myr": {"type": "number"},
                    "places": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "name": {"type": "string"},
                                "type": {"type": "string"},
                                "url": {"type": "string"},
                                "relevance": {"type": "string"},
                            },
                        },
                    },
                    "beginner_tips": {
                        "type": "array",
                        "items": {"type": "string"},
                    },
                },
                "required": ["hobby", "optimized_products", "total_cost_myr", "budget_myr"],
            },
        },
    },
]
