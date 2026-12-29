import { useCallback, useEffect, useRef, useState } from "react";
import { profilingService } from "../services/api";
import { mergeSamplesIntoTree } from "../utils/flameTreeMerge";

const REFRESH_CADENCE_MS = 2000;
const MAX_RECONNECT_ATTEMPTS = 5;

/**
 * Persistent WebSocket streaming hook for a running profiling session.
 * Maintains one WebSocket connection, deduplicates by sequence number,
 * and flushes accumulated stack deltas every 2 seconds to the Flame Graph.
 */
export function useProfilingStream({
  sessionId,
  enabled,
  onTreeUpdate,
  onSessionStopped,
}) {
  const [connectionState, setConnectionState] = useState("disconnected");
  const [paused, setPaused] = useState(false);
  const [lastUpdateAt, setLastUpdateAt] = useState(null);
  const [streamStats, setStreamStats] = useState({
    totalSamples: 0,
    threadCount: 0,
    taskCount: 0,
    lastBatchCount: 0,
    sequence: 0,
  });
  const [recentEvents, setRecentEvents] = useState([]);
  const [newlyObserved, setNewlyObserved] = useState([]);
  const [wsError, setWsError] = useState("");
  const [reconnectNonce, setReconnectNonce] = useState(0);

  const wsRef = useRef(null);
  const pausedRef = useRef(paused);
  const lastSeqRef = useRef(0);
  const pendingSamplesRef = useRef([]);
  const latestTreeRef = useRef(null);
  const pendingMetaRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const setInitialTree = useCallback((tree) => {
    latestTreeRef.current = tree;
  }, []);

  const reconnect = useCallback(() => {
    reconnectAttemptsRef.current = 0;
    setWsError("");
    setReconnectNonce((n) => n + 1);
  }, []);

  // 2-second dashboard update cadence
  useEffect(() => {
    if (!enabled) return undefined;

    const timer = setInterval(() => {
      if (pausedRef.current) return;
      const batch = pendingSamplesRef.current;
      const meta = pendingMetaRef.current;
      if (batch.length === 0 && !meta) return;

      pendingSamplesRef.current = [];
      pendingMetaRef.current = null;

      if (batch.length > 0) {
        const { tree, newlyObserved: fresh } = mergeSamplesIntoTree(
          latestTreeRef.current,
          batch
        );
        latestTreeRef.current = tree;
        onTreeUpdate?.(tree, meta);
        if (fresh.length > 0) {
          setNewlyObserved(fresh.slice(0, 8));
        }
      }
      if (meta) {
        setStreamStats({
          totalSamples: meta.total_samples ?? 0,
          threadCount: meta.thread_count ?? 0,
          taskCount: meta.task_count ?? 0,
          lastBatchCount: batch.length,
          sequence: meta.sequence ?? 0,
        });
        setLastUpdateAt(meta.timestamp || new Date().toISOString());
        if (batch.length > 0) {
          const topFn = batch[0]?.function || "sample";
          setRecentEvents((prev) =>
            [
              {
                id: `${meta.sequence || Date.now()}`,
                seq: meta.sequence || 0,
                count: batch.length,
                topFunction: topFn,
                time: meta.timestamp || new Date().toISOString(),
              },
              ...prev,
            ].slice(0, 5)
          );
        }
      }
    }, REFRESH_CADENCE_MS);

    return () => clearInterval(timer);
  }, [enabled, onTreeUpdate]);

  // Single persistent WebSocket connection per active session
  useEffect(() => {
    if (!enabled || !sessionId || typeof WebSocket === "undefined") {
      setConnectionState("disconnected");
      return undefined;
    }

    let cancelled = false;
    lastSeqRef.current = 0;
    pendingSamplesRef.current = [];
    pendingMetaRef.current = null;
    setConnectionState(
      reconnectAttemptsRef.current > 0 ? "reconnecting" : "connecting"
    );

    const wsUrl = profilingService.getWebSocketUrl(sessionId);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (cancelled) return;
      reconnectAttemptsRef.current = 0;
      setWsError("");
      setConnectionState("connected");
    };

    ws.onmessage = (event) => {
      if (cancelled) return;
      let msg = null;
      try {
        msg = JSON.parse(event.data);
      } catch {
        setWsError("Received malformed WebSocket payload.");
        return;
      }
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "error") {
        setWsError(msg.detail || "WebSocket stream error.");
        setConnectionState("error");
        return;
      }

      const seq = Number(msg.sequence || 0);
      if (seq > 0 && seq <= lastSeqRef.current) {
        // Ignore duplicate or out-of-order updates
        return;
      }
      if (seq > 0) lastSeqRef.current = seq;

      if (msg.type === "session_snapshot") {
        latestTreeRef.current = msg.flame_tree || null;
        if (msg.flame_tree) {
          onTreeUpdate?.(msg.flame_tree, msg);
        }
        setStreamStats({
          totalSamples: msg.total_samples ?? 0,
          threadCount: msg.thread_count ?? 0,
          taskCount: msg.task_count ?? 0,
          lastBatchCount: 0,
          sequence: msg.sequence ?? 0,
        });
        setLastUpdateAt(msg.timestamp || new Date().toISOString());
        setConnectionState(msg.status === "running" ? "streaming" : "connected");
        return;
      }

      if (msg.type === "profiling_update") {
        setConnectionState("streaming");
        if (Array.isArray(msg.samples) && msg.samples.length > 0) {
          pendingSamplesRef.current.push(...msg.samples);
        }
        pendingMetaRef.current = msg;
        return;
      }

      if (msg.type === "session_stopped") {
        setConnectionState("disconnected");
        onSessionStopped?.(msg);
      }
    };

    ws.onerror = () => {
      if (cancelled) return;
      setWsError("WebSocket connection error.");
      setConnectionState("error");
    };

    ws.onclose = (ev) => {
      if (cancelled) return;
      if (ev.code === 4401 || ev.code === 4404) {
        setWsError(ev.reason || "WebSocket session closed by server.");
        setConnectionState("error");
        return;
      }
      if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttemptsRef.current += 1;
        setConnectionState("reconnecting");
        reconnectTimerRef.current = setTimeout(() => {
          setReconnectNonce((n) => n + 1);
        }, 2000);
      } else {
        setConnectionState("disconnected");
      }
    };

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      wsRef.current = null;
    };
  }, [sessionId, enabled, reconnectNonce, onTreeUpdate, onSessionStopped]);

  return {
    connectionState,
    paused,
    setPaused,
    lastUpdateAt,
    streamStats,
    recentEvents,
    newlyObserved,
    wsError,
    reconnect,
    setInitialTree,
  };
}
