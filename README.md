# Hobby Hive

Hobby Hive is an AI-powered hobby starter-kit builder for beginners in Malaysia. The app chats with the user, researches hobby requirements, searches Malaysian product and place sources, optimizes the budget, and can generate a starter-kit proposal.

The project uses:
- FastAPI backend
- Next.js frontend
- chutes.ai for LLM responses
- Tavily for web/product/place research

## Security

No API keys should be committed to this repository.

Local secrets belong in `backend/.env`, which is ignored by git. Use `backend/.env.example` as the template.

## Prerequisites

- Python 3.11+
- Node.js 18+
- npm
- A chutes.ai API key
- A Tavily API key

## 1. Configure Environment Variables

From the repository root:

```powershell
Copy-Item backend\.env.example backend\.env
```

Edit `backend/.env` and fill in your own local values:

```env
CHUTES_API_KEY=
TAVILY_API_KEY=
```

Do not commit `backend/.env`.

## 2. Backend Setup

From the repository root:

```powershell
Set-Location backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

Start the backend:

```powershell
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Backend endpoints:
- Health: `http://localhost:8000/health`
- WebSocket chat: `ws://localhost:8000/ws/chat/{session_id}`
- REST chat fallback: `POST http://localhost:8000/api/chat`

Quick health check:

```powershell
Invoke-WebRequest -UseBasicParsing http://localhost:8000/health
```

## 3. Frontend Setup

Open a second terminal from the repository root:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run dev -- --port 3001
```

Open:

```text
http://localhost:3001
```

If port `3001` is already in use, choose another port:

```powershell
npm.cmd run dev -- --port 3002
```

## 4. Production Frontend Build

From `frontend/`:

```powershell
npm.cmd run build
npm.cmd run start -- --port 3001
```

## 5. End-to-End Smoke Test

With the backend running:

```powershell
$body = @{
  session_id = "smoke-test"
  message = "Hello, reply in one short sentence."
} | ConvertTo-Json

Invoke-WebRequest `
  -UseBasicParsing `
  -Uri http://localhost:8000/api/chat `
  -Method POST `
  -ContentType "application/json" `
  -Body $body
```

Expected result: a JSON response with `session_id`, `response`, and `phase`.

## Project Structure

```text
hobby-hive/
  README.md
  ARCHITECTURE.md
  specs/
    01-pre-item-pipeline.md
    02-post-item-pipeline.md
    03-ui-design.md
  backend/
    main.py
    agent.py
    tools.py
    tool_definitions.py
    prompts.py
    schemas.py
    config.py
    requirements.txt
    .env.example
    report/
      template.html
  frontend/
    app/
    components/
    lib/
    package.json
    tailwind.config.ts
    tsconfig.json
```

## Runtime Notes

- The backend can start without local API keys, but chat and research calls require valid values in `backend/.env`.
- Tavily is loaded lazily, so missing Tavily credentials do not block backend startup.
- The frontend defaults to `http://localhost:8000` and `ws://localhost:8000` for backend communication.
- In PowerShell, use `npm.cmd` instead of `npm` if script execution policy blocks the npm PowerShell shim.

## Active chutes.ai Model Chain

Configured in `backend/config.py`:

```text
deepseek-ai/DeepSeek-V3.2-TEE
Qwen/Qwen3-32B-TEE
zai-org/GLM-5.1-TEE
```

The backend tries the configured model chain in order when a model is congested or times out.
