import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import {
  Activity,
  Database,
  Globe,
  Maximize2,
  Network,
  RefreshCw,
  Server,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { apmService } from "../services/api";

const HEALTH_COLORS = {
  healthy: { stroke: "#45D6C5", bg: "rgba(69, 214, 197, 0.14)", text: "text-[#45D6C5]" },
  degraded: { stroke: "#F5B85B", bg: "rgba(245, 184, 91, 0.14)", text: "text-[#F5B85B]" },
  unhealthy: { stroke: "#F16D83", bg: "rgba(241, 109, 131, 0.16)", text: "text-[#F16D83]" },
};

const TYPE_LABELS = {
  python_app: "Python App",
  api_endpoint: "API Endpoint",
  database: "Database",
  external_http: "External HTTP",
};

function ServiceTypeIcon({ type, className = "h-4 w-4" }) {
  if (type === "database") return <Database className={className} />;
  if (type === "external_http") return <Globe className={className} />;
  if (type === "api_endpoint") return <Activity className={className} />;
  return <Server className={className} />;
}

export default function ServiceMapPage({ searchQuery = "" }) {
  const [mapData, setMapData] = useState({ nodes: [], edges: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [healthFilter, setHealthFilter] = useState("all");
  const [includeStale, setIncludeStale] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  const svgRef = useRef(null);
  const gRef = useRef(null);
  const zoomBehaviorRef = useRef(null);

  const loadServiceMap = useCallback(async () => {
    try {
      setError("");
      const data = await apmService.getServiceMap(includeStale);
      setMapData({ nodes: data?.nodes || [], edges: data?.edges || [] });
      if (data?.nodes?.length && !selectedNodeId) {
        setSelectedNodeId(data.nodes[0].id);
      }
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to load service map");
    } finally {
      setLoading(false);
    }
  }, [selectedNodeId, includeStale]);

  useEffect(() => {
    loadServiceMap();
    const timer = setInterval(loadServiceMap, 10000);
    return () => clearInterval(timer);
  }, [loadServiceMap]);

  useEffect(() => {
    if (!svgRef.current || !gRef.current) return;
    const svg = d3.select(svgRef.current);
    const g = d3.select(gRef.current);
    const zoom = d3
      .zoom()
      .scaleExtent([0.4, 2.5])
      .on("zoom", (event) => {
        g.attr("transform", event.transform.toString());
      });
    svg.call(zoom);
    zoomBehaviorRef.current = zoom;
  }, [mapData.nodes.length]);

  const handleZoom = (factor) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(220)
      .call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const handleResetZoom = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(250)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  };

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mapData.nodes.filter((n) => {
      if (healthFilter !== "all" && n.health_status !== healthFilter) return false;
      if (q && !n.name.toLowerCase().includes(q) && !n.service_type.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [mapData.nodes, healthFilter, searchQuery]);

  const visibleNodeIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const filteredEdges = useMemo(
    () =>
      mapData.edges.filter(
        (e) =>
          visibleNodeIds.has(e.source_service_id) &&
          visibleNodeIds.has(e.target_service_id)
      ),
    [mapData.edges, visibleNodeIds]
  );

  // Deterministic layered topology layout grouped by service_type
  const positionedNodes = useMemo(() => {
    const colOrder = { python_app: 0, api_endpoint: 1, database: 2, external_http: 2 };
    const buckets = { 0: [], 1: [], 2: [] };
    filteredNodes.forEach((n) => {
      const col = colOrder[n.service_type] ?? 1;
      buckets[col].push(n);
    });

    const positions = new Map();
    const colX = { 0: 150, 1: 430, 2: 710 };
    Object.entries(buckets).forEach(([col, list]) => {
      const totalH = Math.max(list.length * 110, 110);
      const startY = Math.max(75, 220 - totalH / 2 + 45);
      list.forEach((node, idx) => {
        positions.set(node.id, {
          ...node,
          x: colX[col],
          y: startY + idx * 110,
        });
      });
    });
    return positions;
  }, [filteredNodes]);

  const selectedNode = useMemo(
    () => mapData.nodes.find((n) => n.id === selectedNodeId) || null,
    [mapData.nodes, selectedNodeId]
  );

  const relatedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return mapData.edges.filter(
      (e) =>
        e.source_service_id === selectedNode.id ||
        e.target_service_id === selectedNode.id
    );
  }, [mapData.edges, selectedNode]);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#45D6C5]/10 text-[#45D6C5]">
            <Network className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#E5ECF5]">
              Application Service Map
            </h2>
            <p className="text-xs text-[#8D9CB5]">
              Observed service topology, dependency edges, latency, and error rates from live traces.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["all", "healthy", "degraded", "unhealthy"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setHealthFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                healthFilter === status
                  ? "bg-[#45D6C5]/15 text-[#45D6C5] ring-1 ring-[#45D6C5]/40"
                  : "bg-[#1D2B40] text-[#8D9CB5] hover:text-[#E5ECF5]"
              }`}
            >
              {status}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIncludeStale((prev) => !prev)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              includeStale
                ? "bg-[#648CFF]/20 text-[#648CFF] ring-1 ring-[#648CFF]/40"
                : "bg-[#1D2B40] text-[#8D9CB5] hover:text-[#E5ECF5]"
            }`}
          >
            {includeStale ? "Showing Stale" : "Hide Stale"}
          </button>
          <button
            type="button"
            onClick={loadServiceMap}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#E5ECF5] hover:bg-[#243550]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#F16D83]/30 bg-[#F16D83]/10 px-4 py-3 text-sm text-[#F16D83]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-12 text-center text-sm text-[#8D9CB5]">
          Loading observed service topology...
        </div>
      ) : filteredNodes.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-12 text-center">
          <Network className="mx-auto mb-3 h-10 w-10 text-[#648CFF]/60" />
          <h3 className="text-base font-semibold text-[#E5ECF5]">
            No observed service topology yet
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-sm text-[#8D9CB5]">
            Service nodes and dependencies appear automatically when instrumented Python applications send distributed traces to{" "}
            <code className="rounded bg-[#1D2B40] px-1.5 py-0.5 text-xs text-[#45D6C5]">
              /api/v1/apm/traces
            </code>
            .
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Interactive Topology Canvas */}
          <div className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-[#111C2D] xl:col-span-2">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
              <span className="text-xs font-medium text-[#8D9CB5]">
                {filteredNodes.length} service(s) · {filteredEdges.length} dependency edge(s)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleZoom(1.2)}
                  title="Zoom In"
                  className="rounded-lg bg-[#1D2B40] p-1.5 text-[#8D9CB5] hover:text-[#E5ECF5]"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZoom(0.8)}
                  title="Zoom Out"
                  className="rounded-lg bg-[#1D2B40] p-1.5 text-[#8D9CB5] hover:text-[#E5ECF5]"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetZoom}
                  title="Reset View"
                  className="rounded-lg bg-[#1D2B40] p-1.5 text-[#8D9CB5] hover:text-[#E5ECF5]"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <svg
              ref={svgRef}
              viewBox="0 0 880 460"
              className="h-[460px] w-full cursor-grab bg-[#080D18]/70 active:cursor-grabbing"
            >
              <defs>
                <marker
                  id="arrow-healthy"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#648CFF" />
                </marker>
                <marker
                  id="arrow-error"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F16D83" />
                </marker>
              </defs>

              <g ref={gRef}>
                {/* Edges */}
                {filteredEdges.map((edge) => {
                  const src = positionedNodes.get(edge.source_service_id);
                  const dst = positionedNodes.get(edge.target_service_id);
                  if (!src || !dst) return null;
                  const isError = edge.error_count > 0;
                  const isHighlighted =
                    selectedNodeId === edge.source_service_id ||
                    selectedNodeId === edge.target_service_id;
                  const x1 = src.x + 88;
                  const y1 = src.y;
                  const x2 = dst.x - 92;
                  const y2 = dst.y;
                  const midX = (x1 + x2) / 2;

                  return (
                    <g key={edge.id}>
                      <path
                        d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                        fill="none"
                        stroke={isError ? "#F16D83" : isHighlighted ? "#45D6C5" : "#648CFF"}
                        strokeWidth={isHighlighted ? 2.4 : 1.6}
                        strokeOpacity={isHighlighted ? 0.95 : 0.55}
                        strokeDasharray="6 4"
                        markerEnd={isError ? "url(#arrow-error)" : "url(#arrow-healthy)"}
                      >
                        <animate
                          attributeName="stroke-dashoffset"
                          from="20"
                          to="0"
                          dur="1.4s"
                          repeatCount="indefinite"
                        />
                      </path>
                      <text
                        x={midX}
                        y={(y1 + y2) / 2 - 8}
                        textAnchor="middle"
                        className="fill-[#8D9CB5] text-[10px]"
                      >
                        {edge.avg_response_ms.toFixed(1)} ms · {edge.request_count} req
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {Array.from(positionedNodes.values()).map((node) => {
                  const theme = HEALTH_COLORS[node.health_status] || HEALTH_COLORS.healthy;
                  const isSelected = node.id === selectedNodeId;
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x - 86}, ${node.y - 34})`}
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        width="172"
                        height="68"
                        rx="12"
                        fill={isSelected ? "#1D2B40" : "#111C2D"}
                        stroke={theme.stroke}
                        strokeWidth={isSelected ? 2.2 : 1.2}
                      />
                      <circle cx="18" cy="22" r="5" fill={theme.stroke} />
                      <text
                        x="30"
                        y="26"
                        className="fill-[#E5ECF5] text-[12px] font-semibold"
                      >
                        {node.name.length > 18 ? `${node.name.slice(0, 17)}…` : node.name}
                      </text>
                      <text
                        x="16"
                        y="48"
                        className="fill-[#8D9CB5] text-[10px]"
                      >
                        {TYPE_LABELS[node.service_type] || node.service_type} · {node.avg_response_ms.toFixed(1)}ms
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Service Inspector Panel */}
          <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5">
            {selectedNode ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D2B40] text-[#45D6C5]">
                      <ServiceTypeIcon type={selectedNode.service_type} />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-[#E5ECF5]">
                        {selectedNode.name}
                      </h3>
                      <p className="text-xs text-[#8D9CB5]">
                        {TYPE_LABELS[selectedNode.service_type] || selectedNode.service_type}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      (HEALTH_COLORS[selectedNode.health_status] || HEALTH_COLORS.healthy).text
                    } bg-[#1D2B40]`}
                  >
                    {selectedNode.health_status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-[#1D2B40]/70 p-3">
                    <p className="text-[11px] text-[#8D9CB5]">Requests</p>
                    <p className="mt-1 text-lg font-semibold text-[#E5ECF5]">
                      {selectedNode.request_count}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#1D2B40]/70 p-3">
                    <p className="text-[11px] text-[#8D9CB5]">Avg Latency</p>
                    <p className="mt-1 text-lg font-semibold text-[#45D6C5]">
                      {selectedNode.avg_response_ms.toFixed(1)} ms
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#1D2B40]/70 p-3">
                    <p className="text-[11px] text-[#8D9CB5]">Error Count</p>
                    <p className="mt-1 text-lg font-semibold text-[#F16D83]">
                      {selectedNode.error_count}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#1D2B40]/70 p-3">
                    <p className="text-[11px] text-[#8D9CB5]">Error Rate</p>
                    <p className="mt-1 text-lg font-semibold text-[#F5B85B]">
                      {selectedNode.error_rate_pct.toFixed(2)}%
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8D9CB5]">
                    Connected Dependencies ({relatedEdges.length})
                  </h4>
                  {relatedEdges.length === 0 ? (
                    <p className="text-xs text-[#8D9CB5]">
                      No downstream or upstream dependencies observed yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {relatedEdges.map((edge) => (
                        <div
                          key={edge.id}
                          className="rounded-lg border border-white/[0.06] bg-[#1D2B40]/50 px-3 py-2 text-xs"
                        >
                          <div className="font-medium text-[#E5ECF5]">
                            {edge.source_name} → {edge.target_name}
                          </div>
                          <div className="mt-0.5 text-[#8D9CB5]">
                            {edge.protocol} · {edge.request_count} calls ·{" "}
                            {edge.avg_response_ms.toFixed(1)} ms avg
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#8D9CB5]">
                Select a service node on the map to inspect its telemetry.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
