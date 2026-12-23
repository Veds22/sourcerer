"""
FastAPI backend for the Sourcerer web UI (Process 2).

Run with:
    uv run uvicorn src.api:app --reload --port 8000

Requires the MCP server (src/mcp_server.py) to be running separately
on port 8001 — this process is only an MCP *client*.
"""
import asyncio
import sys

if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

import json
import logging

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from src import db
from src.llm import stream_reply

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("sourcerer.api")

app = FastAPI(title="Sourcerer API")

import httpx
from fastapi import Request
from fastapi.responses import StreamingResponse

MCP_INTERNAL_URL = "http://127.0.0.1:8001/mcp"


@app.api_route(
    "/mcp",
    methods=["GET", "POST", "DELETE"],
)
async def mcp_proxy(request: Request):
    body = await request.body()

    headers = {
        key: value
        for key, value in request.headers.items()
        if key.lower() not in {"host", "content-length"}
    }

    client = httpx.AsyncClient(timeout=None)

    upstream_request = client.build_request(
        request.method,
        MCP_INTERNAL_URL,
        content=body,
        headers=headers,
        params=request.query_params,
    )

    try:
        response = await client.send(upstream_request, stream=True)
    except Exception:
        await client.aclose()
        raise

    response_headers = {
        key: value
        for key, value in response.headers.items()
        if key.lower()
        not in {"content-length", "transfer-encoding", "connection"}
    }

    async def stream():
        try:
            async for chunk in response.aiter_raw():
                yield chunk
        finally:
            await response.aclose()
            await client.aclose()

    return StreamingResponse(
        stream(),
        status_code=response.status_code,
        headers=response_headers,
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://sourcerer-cyan.vercel.app"],
    allow_methods=["*"],
    allow_headers=["*"],
)

TABLES = {
    "applications": {
        "label": "Applications",
        "description": "Opportunities, progress, and important dates.",
        "columns": (
            "id", "company", "role", "referral", "status", "applied_date",
            "last_update_date", "deadline", "notes", "created_at",
        ),
    },
    "reading_items": {
        "label": "Reading list",
        "description": "Articles, books, and ideas saved for later.",
        "columns": (
            "id", "type", "title", "url", "summary", "tags",
            "raw_content_ref", "saved_at",
        ),
    },
    "links": {
        "label": "Saved links",
        "description": "Useful pages collected in one place.",
        "columns": ("id", "url", "title", "tags", "saved_at"),
    },
    "todos": {
        "label": "Todos",
        "description": "Small next steps that keep things moving.",
        "columns": (
            "id", "description", "due_date", "completed",
            "application_id", "reading_item_id", "created_at",
        ),
    },
}


class ChatRequest(BaseModel):
    message: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/history")
def history(limit: int = 50):
    """Recent chat history, for the UI to render when it first loads."""
    return db.get_recent_messages(limit=limit)


@app.get("/tables")
def list_tables():
    """Return user-facing table names and record counts."""
    conn = db.get_connection()
    try:
        return [
            {
                "name": name,
                "label": table["label"],
                "description": table["description"],
                "count": conn.execute(
                    f"SELECT COUNT(*) AS count FROM {name}"
                ).fetchone()["count"],
            }
            for name, table in TABLES.items()
        ]
    finally:
        conn.close()


@app.get("/tables/{table_name}")
def get_table(
    table_name: str,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    """Return recent rows from one of the user-facing data tables."""
    table = TABLES.get(table_name)
    if table is None:
        raise HTTPException(status_code=404, detail="Table not found")

    columns = table["columns"]
    column_sql = ", ".join(columns)
    conn = db.get_connection()
    try:
        total = conn.execute(
            f"SELECT COUNT(*) AS count FROM {table_name}"
        ).fetchone()["count"]
        rows = conn.execute(
            f"SELECT {column_sql} FROM {table_name} ORDER BY id DESC LIMIT ? OFFSET ?",
            (limit, offset),
        ).fetchall()
    finally:
        conn.close()

    return {
        "name": table_name,
        "label": table["label"],
        "description": table["description"],
        "columns": columns,
        "total": total,
        "rows": [dict(row) for row in rows],
    }


@app.post("/chat")
async def chat(req: ChatRequest):
    """Stream the assistant's reply back as Server-Sent Events.

    Each event's `data` is JSON:
      {"type": "token", "content": "..."}   — a text chunk to append
      {"type": "tool_call", "name": "..."}  — a tool the agent invoked
      {"type": "done"}                      — stream finished
      {"type": "error", "message": "..."}   — something went wrong
    """

    async def event_generator():
        try:
            async for event in stream_reply(req.message):
                yield {"event": "message", "data": json.dumps(event)}
        except Exception as exc:  # noqa: BLE001 — surface any failure to the UI
            logger.exception("stream_reply failed")
            yield {
                "event": "message",
                "data": json.dumps({"type": "error", "message": str(exc)}),
            }

    return EventSourceResponse(event_generator())
