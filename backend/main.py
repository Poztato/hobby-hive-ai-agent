"""FastAPI server — WebSocket chat endpoint + REST fallback.

Run with: uvicorn main:app --reload --port 8000
"""

from __future__ import annotations

import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse

from agent import agent_turn, detect_phase
from prompts import SYSTEM_PROMPT
from schemas import ChatRequest, AgentResponse
from tool_definitions import TOOLS

# Import tools module so @register_tool decorators run
import tools  # noqa: F401


# ── App Setup ──────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Hobby Hive backend started")
    print(f"Tools registered: {list(tools.__dict__.get('TOOL_REGISTRY', {}).keys())}")
    yield
    print("Shutting down")


app = FastAPI(title="Hobby Hive API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session store (sufficient for hackathon)
sessions: dict[str, list[dict]] = {}


def _init_session(session_id: str) -> list[dict]:
    """Initialize a new session with the system prompt."""
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    sessions[session_id] = messages
    return messages


# ── WebSocket Endpoint (primary) ───────────────────────────────────

@app.websocket("/ws/chat/{session_id}")
async def websocket_chat(websocket: WebSocket, session_id: str):
    await websocket.accept()

    if session_id not in sessions:
        _init_session(session_id)

    async def on_tool_call(tool_name: str, args: dict):
        """Push tool activity to frontend for progress display."""
        try:
            await websocket.send_json({
                "type": "tool_call",
                "tool": tool_name,
                "args": args,
            })
        except Exception:
            pass

    try:
        while True:
            user_msg = await websocket.receive_text()
            sessions[session_id].append({"role": "user", "content": user_msg})

            await websocket.send_json({"type": "thinking", "phase": detect_phase(sessions[session_id])})

            response_text = await agent_turn(
                sessions[session_id],
                TOOLS,
                on_tool_call=on_tool_call,
            )

            await websocket.send_json({
                "type": "message",
                "content": response_text,
                "phase": detect_phase(sessions[session_id]),
            })

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "content": str(e)})
        except Exception:
            pass


# ── REST Endpoint (fallback) ──────────────────────────────────────

@app.post("/api/chat", response_model=AgentResponse)
async def rest_chat(req: ChatRequest):
    session_id = req.session_id or str(uuid.uuid4())

    if session_id not in sessions:
        _init_session(session_id)

    sessions[session_id].append({"role": "user", "content": req.message})

    response_text = await agent_turn(sessions[session_id], TOOLS)

    return AgentResponse(
        session_id=session_id,
        response=response_text,
        phase=detect_phase(sessions[session_id]),
    )


# ── Health Check ───────────────────────────────────────────────────

@app.get("/health")
async def health():
    from agent import TOOL_REGISTRY
    return {
        "status": "ok",
        "tools_registered": list(TOOL_REGISTRY.keys()),
        "active_sessions": len(sessions),
    }


# ── Session Management ────────────────────────────────────────────

@app.delete("/api/session/{session_id}")
async def delete_session(session_id: str):
    if session_id in sessions:
        del sessions[session_id]
        return {"deleted": True}
    return {"deleted": False, "reason": "session_not_found"}


@app.get("/api/session/{session_id}/phase")
async def get_phase(session_id: str):
    if session_id not in sessions:
        return {"phase": "unknown", "reason": "session_not_found"}
    return {"phase": detect_phase(sessions[session_id])}
