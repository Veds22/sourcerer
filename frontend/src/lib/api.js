const API_BASE = import.meta.env.DEV
  ? "/api"
  : import.meta.env.VITE_API_BASE || "http://localhost:8000";

/**
 * POST a message to /chat and stream the SSE response.
 *
 * The backend (sse-starlette) sends blocks like:
 *   event: message
 *   data: {"type": "token", "content": "..."}
 *
 * fetch + ReadableStream is used instead of EventSource because
 * EventSource can't send a POST body — this parses the same wire
 * format by hand.
 */
export async function streamChat(message, { onToken, onToolCall, onDone, onError }) {
  let res;
  try {
    res = await fetch(`${API_BASE}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
  } catch (err) {
    onError?.(err);
    return;
  }

  if (!res.ok || !res.body) {
    onError?.(new Error(`Request failed: ${res.status}`));
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let streamError = null;
  let isComplete = false;

  const processBlock = (block) => {
    const dataLine = block.split(/\r?\n/).find((line) => line.startsWith("data:"));
    if (!dataLine) return;

    const jsonStr = dataLine.slice(5).trim();
    if (!jsonStr) return;

    let evt;
    try {
      evt = JSON.parse(jsonStr);
    } catch {
      return;
    }

    switch (evt.type) {
      case "token":
        onToken?.(evt.content);
        break;
      case "tool_call":
        onToolCall?.(evt.name);
        break;
      case "done":
        isComplete = true;
        onDone?.();
        break;
      case "error":
        streamError = new Error(evt.message);
        break;
      default:
        break;
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // sse-starlette may use either LF or CRLF line endings.
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        processBlock(block);
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) processBlock(buffer);

    if (streamError) {
      onError?.(streamError);
    } else if (!isComplete) {
      onError?.(new Error("The response stream ended before it was complete."));
    }
  } catch (err) {
    onError?.(err);
  } finally {
    reader.releaseLock();
  }
}

export async function fetchHistory(limit = 50) {
  const res = await fetch(`${API_BASE}/history?limit=${limit}`);
  if (!res.ok) throw new Error(`Failed to load history: ${res.status}`);
  return res.json();
}