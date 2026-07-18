"use client";
import { useState, useRef } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type AgentEvent = {
  type: string;
  content?: string;
  [key: string]: unknown;
};

export function TaskRunner() {
  const [prompt, setPrompt] = useState("");
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [status, setStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const esRef = useRef<EventSource | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || status === "running") return;

    setEvents([]);
    setStatus("running");

    const res = await fetch(`${API}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });

    if (!res.ok) {
      setStatus("error");
      return;
    }

    const { id } = await res.json() as { id: string };

    esRef.current?.close();
    const es = new EventSource(`${API}/api/tasks/${id}/stream`);
    esRef.current = es;

    es.onmessage = (ev) => {
      const event: AgentEvent = JSON.parse(ev.data as string);
      setEvents((prev) => [...prev, event]);
      if (event.type === "done" || event.type === "error") {
        setStatus(event.type === "done" ? "done" : "error");
        es.close();
      }
    };

    es.onerror = () => {
      setStatus("error");
      es.close();
    };
  }

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 24 }}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe la tarea para el agente..."
          rows={4}
          disabled={status === "running"}
          style={{ padding: 8, fontFamily: "inherit", resize: "vertical" }}
        />
        <button type="submit" disabled={status === "running"}>
          {status === "running" ? "Procesando..." : "Ejecutar agente"}
        </button>
      </form>

      {events.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h3>Progreso</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {events.filter((ev) => ev.type !== "done").map((ev, i) => (
              <EventItem key={i} event={ev} />
            ))}
          </div>
        </div>
      )}

      {status === "done" && (
        <p style={{ color: "green", marginTop: 12 }}>Tarea completada.</p>
      )}
      {status === "error" && (
        <p style={{ color: "red", marginTop: 12 }}>Error al procesar la tarea.</p>
      )}
    </div>
  );
}

function EventItem({ event }: { event: AgentEvent }) {
  const labels: Record<string, string> = {
    assistant: "Claude",
    user: "Tool result",
    system: "Sistema",
    error: "Error",
    raw: "Output",
  };

  const label = labels[event.type] ?? event.type;
  const content =
    typeof event.content === "string"
      ? event.content
      : JSON.stringify(event, null, 2);

  return (
    <div style={{ borderLeft: "3px solid #ccc", paddingLeft: 10 }}>
      <span style={{ fontSize: 11, color: "#888", textTransform: "uppercase" }}>
        {label}
      </span>
      <pre style={{ margin: "4px 0", whiteSpace: "pre-wrap", fontSize: 13 }}>
        {content}
      </pre>
    </div>
  );
}
