import os
from dotenv import load_dotenv

load_dotenv()

# LLM Configuration
CHUTES_API_KEY = os.getenv("CHUTES_API_KEY", "")
CHUTES_BASE_URL = "https://llm.chutes.ai/v1"

PRIMARY_MODEL = "deepseek-ai/DeepSeek-V3.2-TEE"
FALLBACK_MODEL = "Qwen/Qwen3-32B-TEE"
EMERGENCY_MODEL = "zai-org/GLM-5.1-TEE"

MODEL_CHAIN = [PRIMARY_MODEL, FALLBACK_MODEL, EMERGENCY_MODEL]

LLM_TEMPERATURE = 0.3
LLM_MAX_RETRIES = 2

# Tavily Configuration
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY", "")

# Agent Configuration
MAX_TOOL_ROUNDS = 8
SEARCH_MAX_RESULTS = 5
ITEMS_PER_KIT = (5, 8)  # min, max items in a starter kit
SHIPPING_BUFFER_PCT = 0.05  # 5% of budget reserved for shipping

# Malaysian Market
CURRENCY = "MYR"
SEARCH_DOMAINS = ["shopee.com.my", "lazada.com.my", "pgmall.my"]
MALAYSIAN_CITIES = [
    "Kuala Lumpur", "Petaling Jaya", "Shah Alam", "Subang Jaya",
    "Johor Bahru", "George Town", "Ipoh", "Kuching", "Kota Kinabalu",
    "Melaka", "Seremban", "Kuantan", "Kota Bharu", "Alor Setar",
    "Miri", "Sandakan", "Putrajaya", "Cyberjaya",
]
