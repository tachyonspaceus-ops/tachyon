// "use client";

// import React, { useState, useEffect, useRef } from "react";
// import * as d3 from "d3";
// import { Search, Upload, ChevronUp, ChevronDown } from "lucide-react";
// import ReactMarkdown from "react-markdown";
// import remarkGfm from "remark-gfm";

// interface CollapsibleSectionProps {
//   title: string;
//   expanded: boolean;
//   toggle: () => void;
//   children: React.ReactNode;
// }

// const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
//   title,
//   expanded,
//   toggle,
//   children,
// }) => {
//   return (
//     <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
//       <button
//         onClick={toggle}
//         className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
//       >
//         <h3 className="font-semibold text-gray-900">{title}</h3>
//         {expanded ? (
//           <ChevronUp size={20} className="text-gray-400" />
//         ) : (
//           <ChevronDown size={20} className="text-gray-400" />
//         )}
//       </button>
//       {expanded && <div className="px-6 pb-6 space-y-2 border-t border-gray-100">{children}</div>}
//     </div>
//   );
// };


// interface NodeData {
//   id: string;
//   labels: string[] | string;
//   properties: Record<string, any>;
//   relevance_score?: number;
// }

// interface RelationshipData {
//   startNode: string;
//   endNode: string;
//   type: string;
// }

// interface GraphResponse {
//   nodes: NodeData[];
//   relationships: RelationshipData[];
//   suggested_questions?: string[];
// }

// export default function Chatbot() {
//   const [query, setQuery] = useState("");
//   const [mode, setMode] = useState<"normal" | "kg">("normal");
//   const [response, setResponse] = useState<any>(null);
//   const [imageBase64, setImageBase64] = useState<string | null>(null);
//   const [loading, setLoading] = useState(false);
//   const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
//     findings: true,
//     evidence: true,
//     tables: false,
//     gaps: false,
//     reasoning: false,
//   });
//   const graphRef = useRef<SVGSVGElement | null>(null);

//   // Handle image upload
//   const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     const reader = new FileReader();
//     reader.onloadend = () => setImageBase64(reader.result as string);
//     reader.readAsDataURL(file);
//   };

//   // Handle query submission
//   const handleSubmit = async () => {
//     if (!query.trim()) return;
//     setLoading(true);
//     setResponse(null);

//     try {
//       const endpoint =
//         mode === "kg"
//           ? "https://spaceapps-backend-cpdv.onrender.com/graph_query/"
//           : "https://spaceapps-backend-cpdv.onrender.com/chat/";

//       const formData = new FormData();
//       formData.append(mode === "kg" ? "query" : "message", query);
//       formData.append("userId", "1");
//       if (mode === "normal" && imageBase64) formData.append("image", imageBase64);

//       const res = await fetch(endpoint, { method: "POST", body: formData });
//       const data = await res.json();
//       console.log("Response data:", data);
//       setResponse(data);
//     } catch (error) {
//       console.error("Error:", error);
//       setResponse({ error: "Something went wrong." });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const toggleSection = (section: string) => {
//     setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
//   };

//   // ========== GRAPH RENDERING ==========
//   useEffect(() => {
//     if (mode !== "kg" || !response?.nodes || !response?.relationships || !graphRef.current) return;

//     const nodes = (response as GraphResponse).nodes.map((n) => ({
//       id: n.id,
//       label: Array.isArray(n.labels) ? n.labels[0] : n.labels,
//       title: n.properties?.title || n.properties?.name || n.properties?.symbol || n.properties?.id || n.id,
//       details: n.properties,
//       relevance: n.relevance_score,
//     }));

//     const nodeById: Record<string, any> = {};
//     nodes.forEach((n) => (nodeById[n.id] = n));

//     const links = response.relationships.map((r: any) => ({
//       source: nodeById[r.startNode],
//       target: nodeById[r.endNode],
//       type: r.type,
//     }));

//     const svgEl = graphRef.current!;
//     const width = 900;
//     const height = 600;

//     d3.select(svgEl).selectAll("*").remove();
//     const svg = d3.select<SVGSVGElement, unknown>(svgEl).attr("viewBox", `0 0 ${width} ${height}`);
//     const svgGroup = svg.append("g");

//     // Zoom
//     const zoom = d3.zoom<SVGSVGElement, unknown>().on("zoom", (event) => {
//       svgGroup.attr("transform", event.transform);
//     });
//     svg.call(zoom as any);

//     // Tooltip
//     const tooltip = d3
//       .select("body")
//       .append("div")
//       .style("position", "absolute")
//       .style("padding", "8px")
//       .style("background", "white")
//       .style("border", "1px solid #e5e7eb")
//       .style("border-radius", "6px")
//       .style("pointer-events", "none")
//       .style("box-shadow", "0 4px 16px rgba(0,0,0,0.08)")
//       .style("font-size", "13px")
//       .style("color", "#111827")
//       .style("max-width", "360px")
//       .style("opacity", "0");

//     // Arrow defs
//     const defs = svg.append("defs");
//     defs
//       .append("marker")
//       .attr("id", "arrow")
//       .attr("viewBox", "0 -5 10 10")
//       .attr("refX", 18)
//       .attr("refY", 0)
//       .attr("markerWidth", 7)
//       .attr("markerHeight", 7)
//       .attr("orient", "auto")
//       .append("path")
//       .attr("d", "M0,-5L10,0L0,5")
//       .attr("fill", "#9ca3af");

//     // Links
//     const link = svgGroup
//       .selectAll("line")
//       .data(links)
//       .enter()
//       .append("line")
//       .attr("stroke", "#CBD5E1")
//       .attr("stroke-width", 1.4)
//       .attr("marker-end", "url(#arrow)")
//       .attr("stroke-opacity", 0.9);

//     // Nodes
//     const node = svgGroup
//       .selectAll("circle")
//       .data(nodes)
//       .enter()
//       .append("circle")
//       .attr("r", (d: any) => {
//         const rel = typeof d.relevance === "number" ? Math.min(Math.max(d.relevance, 1), 8) : 4;
//         return 6 + rel;
//       })
//       .attr("fill", (d: any) => (d.label === "Paper" ? "#7c3aed" : "#10b981"))
//       .attr("stroke", "#fff")
//       .attr("stroke-width", 1.5)
//       .style("cursor", "pointer")
//       .on("mouseover", (event: any, d: any) => {
//         tooltip.transition().duration(150).style("opacity", 1);
//         tooltip
//           .html(
//             `<div>
//               <strong style="font-size:14px;">${escapeHtml(d.title)}</strong><br/>
//               <small style="color:#6b7280;">${escapeHtml(String(d.label || ""))}</small>
//               <div style="margin-top:6px; color:#374151;">
//                 ${Object.entries(d.details)
//                   .slice(0, 4)
//                   .map(([k, v]) => `<div><strong>${k}:</strong> ${escapeHtml(String(v))}</div>`)
//                   .join("")}
//               </div>
//             </div>`
//           )
//           .style("left", event.pageX + 12 + "px")
//           .style("top", event.pageY - 28 + "px");
//       })
//       .on("mousemove", (event: any) =>
//         tooltip.style("left", event.pageX + 12 + "px").style("top", event.pageY - 28 + "px")
//       )
//       .on("mouseout", () => tooltip.transition().duration(120).style("opacity", 0));

//     // Labels
//     const label = svgGroup
//       .selectAll("text")
//       .data(nodes)
//       .enter()
//       .append("text")
//       .text((d: any) => shortenLabel(d.title, 40))
//       .attr("font-size", 11)
//       .attr("fill", "#111827")
//       .attr("dy", "0.35em")
//       .attr("dx", 10)
//       .style("pointer-events", "none");

//     // Simulation
//     const simulation = d3
//       .forceSimulation(nodes as any)
//       .force(
//         "link",
//         d3
//           .forceLink(links as any)
//           .id((d: any) => d.id)
//           .distance(120)
//           .strength(1)
//       )
//       .force("charge", d3.forceManyBody().strength(-280))
//       .force("center", d3.forceCenter(width / 2, height / 2))
//       .force("collision", d3.forceCollide().radius((d: any) => 20))
//       .on("tick", () => {
//         link
//           .attr("x1", (d: any) => (d.source as any).x)
//           .attr("y1", (d: any) => (d.source as any).y)
//           .attr("x2", (d: any) => (d.target as any).x)
//           .attr("y2", (d: any) => (d.target as any).y);
//         node.attr("cx", (d: any) => d.x).attr("cy", (d: any) => d.y);
//         label.attr("x", (d: any) => d.x).attr("y", (d: any) => d.y);
//       });

//     // Drag
//     node.call(
//       d3
//         .drag<any, any>()
//         .on("start", (event: any, d: any) => {
//           if (!event.active) simulation.alphaTarget(0.3).restart();
//           d.fx = d.x;
//           d.fy = d.y;
//         })
//         .on("drag", (event: any, d: any) => {
//           d.fx = event.x;
//           d.fy = event.y;
//         })
//         .on("end", (event: any, d: any) => {
//           if (!event.active) simulation.alphaTarget(0);
//           d.fx = null;
//           d.fy = null;
//         })
//     );

//     function shortenLabel(str: string, n = 30) {
//       return str.length > n ? str.slice(0, n - 1) + "…" : str;
//     }

//     function escapeHtml(unsafe: string) {
//       return String(unsafe)
//         .replace(/&/g, "&amp;")
//         .replace(/</g, "&lt;")
//         .replace(/>/g, "&gt;")
//         .replace(/"/g, "&quot;")
//         .replace(/'/g, "&#039;");
//     }

//     return () => {
//       simulation.stop();
//       tooltip.remove();
//       d3.select(svgEl).selectAll("*").remove();
//     };
//   }, [response, mode]);

//   // ========== RENDER ==========
//   return (
//     <div className="flex flex-col h-screen bg-white">
//       {/* Header */}
//       <div className="border-b border-gray-200 bg-white sticky top-0 z-10 flex-shrink-0">
//         <div className="max-w-4xl mx-auto px-4 py-4">
//           <h1 className="text-xl font-semibold text-gray-900">Research Assistant</h1>
//         </div>
//       </div>

//       <div className="flex-1 overflow-y-auto">
//         <div className="max-w-4xl mx-auto px-4 py-6">
//           {/* Mode Toggle */}
//           <div className="flex gap-2 mb-6">
//             <button
//               className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
//                 mode === "normal" ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:bg-gray-100"
//               }`}
//               onClick={() => setMode("normal")}
//             >
//               Normal Mode
//             </button>
//             <button
//               className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
//                 mode === "kg" ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:bg-gray-100"
//               }`}
//               onClick={() => setMode("kg")}
//             >
//               Knowledge Graph
//             </button>
//           </div>

//           {/* Query Input */}
//           <div className="mb-6">
//             <div className="relative">
//               <textarea
//                 className="w-full border border-gray-300 rounded-lg p-4 pr-12 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
//                 placeholder={
//                   mode === "kg"
//                     ? "Enter a graph query (e.g., 'Show papers about lettuce and microbiome')..."
//                     : "Message Research Assistant..."
//                 }
//                 rows={3}
//                 value={query}
//                 onChange={(e) => setQuery(e.target.value)}
//                 onKeyDown={(e) => {
//                   if (e.key === "Enter" && !e.shiftKey) {
//                     e.preventDefault();
//                     handleSubmit();
//                   }
//                 }}
//               />
//               <button
//                 onClick={handleSubmit}
//                 disabled={loading || !query.trim()}
//                 className="absolute right-2 bottom-2 p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
//               >
//                 <Search size={20} />
//               </button>
//             </div>

//             {mode === "normal" && (
//               <div className="mt-3">
//                 <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer hover:text-gray-900">
//                   <Upload size={16} />
//                   <span>Upload image (optional)</span>
//                   <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
//                 </label>
//               </div>
//             )}
//           </div>

//           {/* Loading */}
//           {loading && (
//             <div className="flex items-center gap-3 text-gray-500 mb-6">
//               <div className="w-4 h-4 border-2 border-gray-300 border-t-purple-600 rounded-full animate-spin" />
//               <span>Thinking...</span>
//             </div>
//           )}

//           {/* Normal mode results */}
//            {/* Normal mode results (keeps your original rendering unchanged) */}
//            {/* Normal Mode Results */}
//           {mode === "normal" && response && response.reply && (
//             <div className="space-y-4">
//               {/* Answer */}
//               {response.reply.answer && (
//                 <div className="bg-white border border-gray-200 rounded-lg p-6">
//                   <ReactMarkdown remarkPlugins={[remarkGfm]}>
//           {response.reply.answer}
//         </ReactMarkdown>
//                 </div>
//               )}

//               {/* Answer */}
//               {response.reply.reasoning && (
//                 <CollapsibleSection
//                 title="Reasoning"
//                   expanded={expandedSections.reasoning}
//                   toggle={() => toggleSection("reasoning")}
//                 >
//                 <div className="bg-white border border-gray-200 rounded-lg p-6">
//                 <p className="text-gray-900 leading-relaxed whitespace-pre-line">{response.reply.reasoning}</p>
//                 </div>
//                 </CollapsibleSection>
                
//               )}

//               {/* Key Findings */}
//               {response.reply.key_findings?.length > 0 && (
//                 <CollapsibleSection
//                   title="Key Findings"
//                   expanded={expandedSections.findings}
//                   toggle={() => toggleSection("findings")}
//                 >
//                   <ul className="space-y-2">
//                     {response.reply.key_findings.map((kf: string, idx: number) => (
//                       <li key={idx} className="flex gap-3 items-start">
//                         <span className="w-2 h-2 bg-purple-600 rounded-full mt-2 flex-shrink-0" />
//                         <p className="text-gray-700">{kf}</p>
//                       </li>
//                     ))}
//                   </ul>
//                 </CollapsibleSection>
//               )}

//               {/* Evidence Summary */}
//               {response.reply.evidence_summary?.length > 0 && (
//                 <CollapsibleSection
//                   title="Evidence Summary"
//                   expanded={expandedSections.evidence}
//                   toggle={() => toggleSection("evidence")}
//                 >
//                   <div className="overflow-auto max-h-96 border-t border-gray-100">
//                     <table className="min-w-full divide-y divide-gray-200">
//                       <thead className="bg-gray-50 sticky top-0">
//                         <tr>
//                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Claim</th>
//                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
//                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Confidence</th>
//                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
//                         </tr>
//                       </thead>
//                       <tbody className="bg-white divide-y divide-gray-200">
//                         {response.reply.evidence_summary.map((ev: any, idx: number) => (
//                           <tr key={idx} className="hover:bg-gray-50">
//                             <td className="px-6 py-4 text-sm text-gray-900">{ev.claim}</td>
//                             <td className="px-6 py-4 text-sm text-gray-600">{ev.source || "N/A"}</td>
//                             <td className="px-6 py-4">
//                               <span
//                                 className={`px-2 py-1 text-xs font-medium rounded-full ${
//                                   ev.confidence >= 0.8
//                                     ? "bg-green-100 text-green-700"
//                                     : ev.confidence >= 0.5
//                                     ? "bg-yellow-100 text-yellow-700"
//                                     : "bg-red-100 text-red-700"
//                                 }`}
//                               >
//                                 {ev.confidence !== null ? ev.confidence.toFixed(2) : "N/A"}
//                               </span>
//                             </td>
//                             <td className="px-6 py-4 text-sm text-gray-600">{ev.evidence_type}</td>
//                           </tr>
//                         ))}
//                       </tbody>
//                     </table>
//                   </div>
//                 </CollapsibleSection>
//               )}

//                 {/* Relevant Tables */}
// {/* ✅ Relevant Tables */}
// {(() => {
//   const tables =
//     response.relevant_tables ||
//     response.reply?.relevant_tables ||
//     [];

//   if (!Array.isArray(tables) || tables.length === 0) return null;

//   return (
//     <CollapsibleSection
//       title={`Relevant Tables (${tables.length})`}
//       expanded={expandedSections.tables}
//       toggle={() => toggleSection("tables")}
//     >
//       <div className="space-y-6 overflow-auto max-h-96 border-t border-gray-100 pt-4">
//         {tables.map((tableData: any, idx: number) => {
//           const rows: Record<string, any>[] = Array.isArray(tableData.table_json)
//             ? tableData.table_json
//             : tableData.table_json
//             ? [tableData.table_json]
//             : [];

//           if (rows.length === 0) return null;
//           const headers: string[] = Object.keys(rows[0] || {});

//           return (
//             <div key={idx} className="overflow-x-auto">
//               <h4 className="font-medium text-gray-900 mb-3">
//                 {tableData.table_name || `Table ${idx + 1}`}
//               </h4>
//               <div className="overflow-x-auto border border-gray-200 rounded-lg">
//                 <table className="min-w-full divide-y divide-gray-200 text-sm">
//                   <thead className="bg-gray-50 sticky top-0">
//                     <tr>
//                       {headers.map((header: string) => (
//                         <th
//                           key={header}
//                           className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
//                         >
//                           {header}
//                         </th>
//                       ))}
//                     </tr>
//                   </thead>
//                   <tbody className="bg-white divide-y divide-gray-200">
//                     {rows.map((row: Record<string, any>, rowIdx: number) => (
//                       <tr key={rowIdx} className="hover:bg-gray-50">
//                         {headers.map((header: string) => (
//                           <td
//                             key={header}
//                             className="px-4 py-2 text-gray-700 whitespace-pre-line"
//                           >
//                             {String(row[header] ?? "")}
//                           </td>
//                         ))}
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             </div>
//           );
//         })}
//       </div>
//     </CollapsibleSection>
//   );
// })()}

// {/* ✅ Relevant Figures */}
// {(() => {
//   const figures =
//     response.relevant_figures ||
//     response.reply?.relevant_figures ||
//     [];

//   if (!Array.isArray(figures) || figures.length === 0) return null;

//   return (
//     <CollapsibleSection
//       title={`Relevant Figures (${figures.length})`}
//       expanded={expandedSections.figures}
//       toggle={() => toggleSection("figures")}
//     >
//       <div className="px-2 pb-6 space-y-6 border-t border-gray-100 pt-4">
//         {figures.map((fig, idx) => {
//           if (!fig) return null;

//           // Determine MIME type
//           let mimeType = "image/png";
//           if (fig.base64_image?.startsWith("/9j/")) {
//             mimeType = "image/jpeg";
//           }

//           // Handle both "data:image/png;base64,..." and plain base64 strings
//           const imageSrc = fig.base64_image?.startsWith("data:")
//             ? fig.base64_image
//             : `data:${mimeType};base64,${fig.base64_image}`;

//           return (
//             <div
//               key={idx}
//               className="space-y-3 border border-gray-200 rounded-lg p-4 bg-white"
//             >
//               <div className="text-sm text-gray-700 space-y-1">
//                 {fig.source && (
//                   <p>
//                     <strong>Source:</strong> {fig.source}
//                   </p>
//                 )}
//                 {fig.item_id && (
//                   <p>
//                     <strong>ID:</strong> {fig.item_id}
//                   </p>
//                 )}
//                 {fig.relevance_score !== undefined && (
//                   <p>
//                     <strong>Relevance Score:</strong> {fig.relevance_score}
//                   </p>
//                 )}
//                 {fig.details && (
//                   <p>
//                     <strong>Details:</strong> {fig.details}
//                   </p>
//                 )}
//               </div>

//               {fig.base64_image && (
//                 <img
//                   src={imageSrc}
//                   alt={`Figure ${idx + 1} - ${fig.item_id}`}
//                   className="w-full max-w-2xl border border-gray-200 rounded-lg object-contain"
//                 />
//               )}
//             </div>
//           );
//         })}
//       </div>
//     </CollapsibleSection>
//   );
// })()}


//             </div>
//           )}
//           {/* Knowledge Graph results */}
//           {mode === "kg" && response && (
//             <div className="space-y-6">
//               {response.suggested_questions && response.suggested_questions.length > 0 && (
//                 <div className="bg-white border border-gray-200 rounded-lg p-6">
//                   <h3 className="font-semibold text-gray-900 mb-4">Suggested Questions</h3>
//                   <div className="flex flex-wrap gap-2">
//                     {response.suggested_questions.map((q: string, idx: number) => (
//                       <button
//                         key={idx}
//                         onClick={() => setQuery(q)}
//                         className="px-3 py-1.5 bg-gray-100 rounded-full text-sm text-gray-700 hover:bg-purple-100 hover:text-purple-700 transition-colors"
//                       >
//                         {q}
//                       </button>
//                     ))}
//                   </div>
//                 </div>
//               )}
//               <div className="bg-white border border-gray-200 rounded-lg p-4">
//                 <svg ref={graphRef} className="w-full h-[600px]" />
//               </div>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }
// "use client";

// import React, { useState, useEffect, useRef } from "react";
// import * as d3 from "d3";
// import { Search, Upload, ChevronUp, ChevronDown } from "lucide-react";
// import ReactMarkdown from "react-markdown";
// import remarkGfm from "remark-gfm";

// interface CollapsibleSectionProps {
//   title: string;
//   expanded: boolean;
//   toggle: () => void;
//   children: React.ReactNode;
// }

// const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
//   title,
//   expanded,
//   toggle,
//   children,
// }) => {
//   return (
//     <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
//       <button
//         onClick={toggle}
//         className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
//       >
//         <h3 className="font-semibold text-gray-900">{title}</h3>
//         {expanded ? (
//           <ChevronUp size={20} className="text-gray-400" />
//         ) : (
//           <ChevronDown size={20} className="text-gray-400" />
//         )}
//       </button>
//       {expanded && <div className="px-6 pb-6 space-y-2 border-t border-gray-100">{children}</div>}
//     </div>
//   );
// };

// interface NodeData {
//   id: string;
//   labels: string[] | string;
//   properties: Record<string, any>;
//   relevance_score?: number;
// }

// interface RelationshipData {
//   startNode: string;
//   endNode: string;
//   type: string;
// }

// interface GraphResponse {
//   nodes: NodeData[];
//   relationships: RelationshipData[];
//   suggested_questions?: string[];
// }

// export default function Chatbot() {
//   const [query, setQuery] = useState("");
//   const [mode, setMode] = useState<"normal" | "kg">("normal");
//   const [response, setResponse] = useState<any>(null);
//   const [imageFile, setImageFile] = useState<File | null>(null);
//   const [loading, setLoading] = useState(false);
//   const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
//     findings: true,
//     evidence: true,
//     tables: false,
//     gaps: false,
//     reasoning: false,
//   });
//   const graphRef = useRef<SVGSVGElement | null>(null);

//   // Handle image upload
//   const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     setImageFile(file);
//   };

//   // Handle query submission
//   const handleSubmit = async () => {
//     if (!query.trim()) return;
//     setLoading(true);
//     setResponse(null);

//     try {
//       const endpoint =
//         mode === "kg"
//           ? "https://spaceapps-backend-cpdv.onrender.com/graph_query/"
//           : "https://spaceapps-backend-cpdv.onrender.com/chat/";

//       const formData = new FormData();
//       formData.append(mode === "kg" ? "query" : "message", query);
//       formData.append("userId", "1");
//       if (mode === "normal" && imageFile) formData.append("image", imageFile);

//       const res = await fetch(endpoint, { method: "POST", body: formData });
//       const data = await res.json();
//       console.log("Response data:", data);
//       setResponse(data);
//     } catch (error) {
//       console.error("Error:", error);
//       setResponse({ error: "Something went wrong." });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const toggleSection = (section: string) => {
//     setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
//   };

//   // ========== GRAPH RENDERING ==========
//   useEffect(() => {
//     if (mode !== "kg" || !response?.nodes || !response?.relationships || !graphRef.current) return;

//     const nodes = (response as GraphResponse).nodes.map((n) => ({
//       id: n.id,
//       label: Array.isArray(n.labels) ? n.labels[0] : n.labels,
//       title: n.properties?.title || n.properties?.name || n.properties?.symbol || n.properties?.id || n.id,
//       details: n.properties,
//       relevance: n.relevance_score,
//     }));

//     const nodeById: Record<string, any> = {};
//     nodes.forEach((n) => (nodeById[n.id] = n));

//     const links = response.relationships.map((r: any) => ({
//       source: nodeById[r.startNode],
//       target: nodeById[r.endNode],
//       type: r.type,
//     }));

//     const svgEl = graphRef.current!;
//     const width = 900;
//     const height = 600;

//     d3.select(svgEl).selectAll("*").remove();
//     const svg = d3.select<SVGSVGElement, unknown>(svgEl).attr("viewBox", `0 0 ${width} ${height}`);
//     const svgGroup = svg.append("g");

//     const zoom = d3.zoom<SVGSVGElement, unknown>().on("zoom", (event) => {
//       svgGroup.attr("transform", event.transform);
//     });
//     svg.call(zoom as any);

//     const tooltip = d3
//       .select("body")
//       .append("div")
//       .style("position", "absolute")
//       .style("padding", "8px")
//       .style("background", "white")
//       .style("border", "1px solid #e5e7eb")
//       .style("border-radius", "6px")
//       .style("pointer-events", "none")
//       .style("box-shadow", "0 4px 16px rgba(0,0,0,0.08)")
//       .style("font-size", "13px")
//       .style("color", "#111827")
//       .style("max-width", "360px")
//       .style("opacity", "0");

//     const defs = svg.append("defs");
//     defs
//       .append("marker")
//       .attr("id", "arrow")
//       .attr("viewBox", "0 -5 10 10")
//       .attr("refX", 18)
//       .attr("refY", 0)
//       .attr("markerWidth", 7)
//       .attr("markerHeight", 7)
//       .attr("orient", "auto")
//       .append("path")
//       .attr("d", "M0,-5L10,0L0,5")
//       .attr("fill", "#9ca3af");

//     const link = svgGroup
//       .selectAll("line")
//       .data(links)
//       .enter()
//       .append("line")
//       .attr("stroke", "#CBD5E1")
//       .attr("stroke-width", 1.4)
//       .attr("marker-end", "url(#arrow)")
//       .attr("stroke-opacity", 0.9);

//     const node = svgGroup
//       .selectAll("circle")
//       .data(nodes)
//       .enter()
//       .append("circle")
//       .attr("r", (d: any) => {
//         const rel = typeof d.relevance === "number" ? Math.min(Math.max(d.relevance, 1), 8) : 4;
//         return 6 + rel;
//       })
//       .attr("fill", (d: any) => (d.label === "Paper" ? "#7c3aed" : "#10b981"))
//       .attr("stroke", "#fff")
//       .attr("stroke-width", 1.5)
//       .style("cursor", "pointer")
//       .on("mouseover", (event: any, d: any) => {
//         tooltip.transition().duration(150).style("opacity", 1);
//         tooltip
//           .html(
//             `<div>
//               <strong style="font-size:14px;">${escapeHtml(d.title)}</strong><br/>
//               <small style="color:#6b7280;">${escapeHtml(String(d.label || ""))}</small>
//               <div style="margin-top:6px; color:#374151;">
//                 ${Object.entries(d.details)
//                   .slice(0, 4)
//                   .map(([k, v]) => `<div><strong>${k}:</strong> ${escapeHtml(String(v))}</div>`)
//                   .join("")}
//               </div>
//             </div>`
//           )
//           .style("left", event.pageX + 12 + "px")
//           .style("top", event.pageY - 28 + "px");
//       })
//       .on("mousemove", (event: any) =>
//         tooltip.style("left", event.pageX + 12 + "px").style("top", event.pageY - 28 + "px")
//       )
//       .on("mouseout", () => tooltip.transition().duration(120).style("opacity", 0));

//     const label = svgGroup
//       .selectAll("text")
//       .data(nodes)
//       .enter()
//       .append("text")
//       .text((d: any) => shortenLabel(d.title, 40))
//       .attr("font-size", 11)
//       .attr("fill", "#111827")
//       .attr("dy", "0.35em")
//       .attr("dx", 10)
//       .style("pointer-events", "none");

//     const simulation = d3
//       .forceSimulation(nodes as any)
//       .force(
//         "link",
//         d3
//           .forceLink(links as any)
//           .id((d: any) => d.id)
//           .distance(120)
//           .strength(1)
//       )
//       .force("charge", d3.forceManyBody().strength(-280))
//       .force("center", d3.forceCenter(width / 2, height / 2))
//       .force("collision", d3.forceCollide().radius((d: any) => 20))
//       .on("tick", () => {
//         link
//           .attr("x1", (d: any) => (d.source as any).x)
//           .attr("y1", (d: any) => (d.source as any).y)
//           .attr("x2", (d: any) => (d.target as any).x)
//           .attr("y2", (d: any) => (d.target as any).y);
//         node.attr("cx", (d: any) => d.x).attr("cy", (d: any) => d.y);
//         label.attr("x", (d: any) => d.x).attr("y", (d: any) => d.y);
//       });

//     node.call(
//       d3
//         .drag<any, any>()
//         .on("start", (event: any, d: any) => {
//           if (!event.active) simulation.alphaTarget(0.3).restart();
//           d.fx = d.x;
//           d.fy = d.y;
//         })
//         .on("drag", (event: any, d: any) => {
//           d.fx = event.x;
//           d.fy = event.y;
//         })
//         .on("end", (event: any, d: any) => {
//           if (!event.active) simulation.alphaTarget(0);
//           d.fx = null;
//           d.fy = null;
//         })
//     );

//     function shortenLabel(str: string, n = 30) {
//       return str.length > n ? str.slice(0, n - 1) + "…" : str;
//     }

//     function escapeHtml(unsafe: string) {
//       return String(unsafe)
//         .replace(/&/g, "&amp;")
//         .replace(/</g, "&lt;")
//         .replace(/>/g, "&gt;")
//         .replace(/"/g, "&quot;")
//         .replace(/'/g, "&#039;");
//     }

//     return () => {
//       simulation.stop();
//       tooltip.remove();
//       d3.select(svgEl).selectAll("*").remove();
//     };
//   }, [response, mode]);

//   return (
//     // <div className="flex flex-col h-screen bg-white">
//     //   {/* Header */}
//     //   <div className="border-b border-gray-200 bg-white sticky top-0 z-10 flex-shrink-0">
//     //     <div className="max-w-4xl mx-auto px-4 py-4">
//     //       <h1 className="text-xl font-semibold text-gray-900">Research Assistant</h1>
//     //     </div>
//     //   </div>

//     //   <div className="flex-1 overflow-y-auto">
//     //     <div className="max-w-4xl mx-auto px-4 py-6">
//     //       {/* Mode Toggle */}
//     //       <div className="flex gap-2 mb-6">
//     //         <button
//     //           className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
//     //             mode === "normal" ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:bg-gray-100"
//     //           }`}
//     //           onClick={() => setMode("normal")}
//     //         >
//     //           Normal Mode
//     //         </button>
//     //         <button
//     //           className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
//     //             mode === "kg" ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:bg-gray-100"
//     //           }`}
//     //           onClick={() => setMode("kg")}
//     //         >
//     //           Knowledge Graph
//     //         </button>
//     //       </div>
// <div
//       className="h-screen flex flex-col p-4 md:p-8"
//       style={{ background: "#000", fontFamily: "'Mona Sans', sans-serif", color: "#fff" }}
//     >
//       {/* Header - RSS theme gradient heading & muted subhead */}
//       <div style={{background: "#000" }}>
//         <div className="mb-2 " style={{textAlign: "left", maxWidth: '100%', margin: "0 auto 1.5rem auto"}}>
//           <h1
//             style={{
//               fontFamily: 'Metrophobic, sans-serif',
//               fontWeight: 400,
//               fontSize: '2.5rem',
//               background: "linear-gradient(90deg,#3b82f6,#a855f7)",
//               backgroundClip: 'text',
//               WebkitBackgroundClip: 'text',
//               color: 'transparent',
//               WebkitTextFillColor: 'transparent',
//               margin: 0,
//               letterSpacing: '.07em',
//               display: 'block',
//             }}
//           >
//             NASA Research Assistant
//           </h1>
//           <div style={{
//             fontFamily: 'Mona Sans, sans-serif',
//             fontWeight: 400,
//             color: '#a1a1aa',
//             marginTop: '0.5rem'
//           }}>
//             Ask science questions or search the space knowledge base
//           </div>
//         </div>
//         {/* Mode Toggle Pills */}
//         <div style={{ display: "flex", gap: ".7rem" , flexDirection:"row-reverse",marginBottom: "1.5rem" }}>
//           <button
//             style={{
//               padding: "0.4rem 1.1rem",
//               color: mode === "kg" ? "#fff" : "#8b97a6",
//               fontWeight: 600,
//               background: mode === "kg"
//                 ? "linear-gradient(90deg,#3b82f6,#a855f7)"
//                 : "transparent",
//               border: "2px solid #fff",
//               borderRadius: 16,
//               fontFamily: "Mona Sans, sans-serif",
//               fontSize: ".97rem",
//               transition: "all .18s"
//             }}
//             onClick={() => setMode("kg")}
//           >
//             Knowledge Graph
//           </button>
//            <button
//             style={{
//               padding: "0.4rem 1.1rem",
//               color: mode === "normal" ? "#fff" : "#8b97a6",
//               fontWeight: 600,
//               background: mode === "normal"
//                 ? "linear-gradient(90deg,#3b82f6,#a855f7)"
//                 : "transparent",
//               border: "2px solid #fff",
//               borderRadius: 16,
//               fontFamily: "Mona Sans, sans-serif",
//               fontSize: ".97rem",
//               transition: "all .18s"
//             }}
//             onClick={() => setMode("normal")}
//           >
//             Normal Mode
//           </button>
//         </div>
//       </div>
//       {/* Main chat/message list - scrolls if content overflows, always leaves space for sticky input */}
//       <div
//         style={{
//           flex: 1,
//           background: "#000",
//           overflowY: "auto",
//           padding: "2rem 0 1rem",
//           maxWidth: 860,
//           margin: "0 auto",
//           width: "100%",
//           display: "flex",
//           flexDirection: "column",
//         }}
//         className="custom-scrollbar" 
//       >
//         {/* Example: list your chat messages here, styled as dark tall cards */}
//         {/* Replace this with actual message map */}
//         {/* Example single message */}
//         {/* <div style={{
//           background: "#181b26",
//           borderRadius: "20px",
//           border: "1px solid #232838",
//           margin: "0 1.3rem 1.1rem",
//           padding: "1.1rem 1.5rem",
//           boxShadow: "0 4px 20px 0 #171a2225"
//         }}>
//           Message content here
//         </div> */}
//         {/* Place chat session/results in this space, styled as above */}
//         {/* ... put your chat response rendering logic here (unchanged) ... */}
//       </div>
        

//       {/* Sticky chat input bar */}
//       <div
//         style={{
//           width: "100%",
//           background: "#000",
//           borderTop: "1px solid #232838",
//           padding: "1.2rem 1.5rem",
//           position: "sticky",
//           bottom: 0,
//           left: 0,
//           zIndex: 22,
//           maxWidth: 860,
//           margin: "0 auto"
//         }}
//       >
//         <form
//           style={{
//             display: "flex",
//             alignItems:"justifyContent:space-between",
//             gap: ".9rem",
//             width: "100%",
//           }}
//           onSubmit={e => { e.preventDefault(); handleSubmit(); }}
//         >
//           <textarea
//             value={query}
//             onChange={e => setQuery(e.target.value)}
//             placeholder="Ask a NASA question, or search a paper…"
//             rows={1}
//             style={{
//               flex: 1,
//               minHeight: "46px",
//               maxHeight: "130px",
//               resize: "none",
//               borderRadius: "16px",
//               border: "2px solid white",
//               background: "transparent",
//               padding: "0.85rem 1.3rem",
//               color: "white",
//               fontFamily: "Mona Sans, sans-serif",
//               fontSize: "1.05rem",
//               outline: "none",
//               lineHeight: "1.5",
//               boxShadow: "none",
//             }}
//             disabled={loading}
//             onKeyDown={e => {
//               if (e.key === "Enter" && !e.shiftKey) {
//                 e.preventDefault();
//                 handleSubmit();
//               }
//             }}
//           />
//           <button
//             type="submit"
//             disabled={loading || !query.trim()}
//             style={{
//               borderRadius: "16px",          // pill shape with nice radius
//     background: "linear-gradient(90deg,#3b82f6,#a855f7)", // gradient background
//     width: "80px",                // expanded width for pill button
//     height: "46px",               // fixed height as input
//     display: "flex",
//     justifyContent: "center",
//     alignItems: "center",
//     cursor: loading || !query.trim() ? "not-allowed" : "pointer",
//     opacity: loading || !query.trim() ? 0.6 : 1,
//     border: "none",
//     padding: 0, // no padding as width and height are fixed
//             }}
//           >
//             <Search size={23} color="white" style={{ verticalAlign: "middle" }} />
//           </button>
//           {mode === "normal" && (
//            <label style={{ cursor: "pointer",display: "flex", alignItems: "center"}}>
//   <Upload size={26} color="#5f86e6" />
//   <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: "none" }} />
// </label>
//           )}
//         </form>
//       </div>
//     </div>
//   );


//           {/* Query Input */}
//           <div className="mb-6">
//             <div className="relative">
//               <textarea
//                 className="w-full border border-gray-300 rounded-lg p-4 pr-12 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
//                 placeholder={
//                   mode === "kg"
//                     ? "Enter a graph query (e.g., 'Show papers about lettuce and microbiome')..."
//                     : "Message Research Assistant..."
//                 }
//                 rows={3}
//                 value={query}
//                 onChange={(e) => setQuery(e.target.value)}
//                 onKeyDown={(e) => {
//                   if (e.key === "Enter" && !e.shiftKey) {
//                     e.preventDefault();
//                     handleSubmit();
//                   }
//                 }}
//               />
//               <button
//                 onClick={handleSubmit}
//                 disabled={loading || !query.trim()}
//                 className="absolute right-2 bottom-2 p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
//               >
//                 <Search size={20} />
//               </button>
//             </div>

//             {/* ✅ Image upload chip */}
//             {mode === "normal" && (
//               <div className="mt-3 space-y-3">
//                 <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer hover:text-gray-900">
//                   <Upload size={16} />
//                   <span>Attach image (optional)</span>
//                   <input
//                     type="file"
//                     accept="image/*"
//                     onChange={handleImageUpload}
//                     className="hidden"
//                   />
//                 </label>

//                 {imageFile && (
//                   <div className="inline-flex items-center gap-2 bg-gray-100 text-gray-700 text-sm px-3 py-1 rounded-full border border-gray-300 mt-2">
//                     📎 {imageFile.name}
//                     <button
//                       onClick={() => setImageFile(null)}
//                       className="text-gray-500 hover:text-red-500 font-bold"
//                       title="Remove file"
//                     >
//                       ×
//                     </button>
//                   </div>
//                 )}
//               </div>
//             )}
//           </div>

//           {/* Loading */}
//           {loading && (
//             <div className="flex items-center gap-3 text-gray-500 mb-6">
//               <div className="w-4 h-4 border-2 border-gray-300 border-t-purple-600 rounded-full animate-spin" />
//               <span>Thinking...</span>
//             </div>
//           )}

//   {/* Normal Mode Results */}
//            {mode === "normal" && response && response.reply && (
//             <div className="space-y-4">
//               {/* Answer */}
//               {response.reply.answer && (
//                 <div className="bg-white border border-gray-200 rounded-lg p-6">
//                   <ReactMarkdown remarkPlugins={[remarkGfm]}>
//           {response.reply.answer}
//         </ReactMarkdown>
//                 </div>
//               )}

//               {/* Answer */}
//               {response.reply.reasoning && (
//                 <CollapsibleSection
//                 title="Reasoning"
//                   expanded={expandedSections.reasoning}
//                   toggle={() => toggleSection("reasoning")}
//                 >
//                 <div className="bg-white border border-gray-200 rounded-lg p-6">
//                 <p className="text-gray-900 leading-relaxed whitespace-pre-line">{response.reply.reasoning}</p>
//                 </div>
//                 </CollapsibleSection>
                
//               )}

//               {/* Key Findings */}
//               {response.reply.key_findings?.length > 0 && (
//                 <CollapsibleSection
//                   title="Key Findings"
//                   expanded={expandedSections.findings}
//                   toggle={() => toggleSection("findings")}
//                 >
//                   <ul className="space-y-2">
//                     {response.reply.key_findings.map((kf: string, idx: number) => (
//                       <li key={idx} className="flex gap-3 items-start">
//                         <span className="w-2 h-2 bg-purple-600 rounded-full mt-2 flex-shrink-0" />
//                         <p className="text-gray-700">{kf}</p>
//                       </li>
//                     ))}
//                   </ul>
//                 </CollapsibleSection>
//               )}

//               {/* Evidence Summary */}
//               {response.reply.evidence_summary?.length > 0 && (
//                 <CollapsibleSection
//                   title="Evidence Summary"
//                   expanded={expandedSections.evidence}
//                   toggle={() => toggleSection("evidence")}
//                 >
//                   <div className="overflow-auto max-h-96 border-t border-gray-100">
//                     <table className="min-w-full divide-y divide-gray-200">
//                       <thead className="bg-gray-50 sticky top-0">
//                         <tr>
//                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Claim</th>
//                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
//                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Confidence</th>
//                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
//                         </tr>
//                       </thead>
//                       <tbody className="bg-white divide-y divide-gray-200">
//                         {response.reply.evidence_summary.map((ev: any, idx: number) => (
//                           <tr key={idx} className="hover:bg-gray-50">
//                             <td className="px-6 py-4 text-sm text-gray-900">{ev.claim}</td>
//                             <td className="px-6 py-4 text-sm text-gray-600">{ev.source || "N/A"}</td>
//                             <td className="px-6 py-4">
//                               <span
//                                 className={`px-2 py-1 text-xs font-medium rounded-full ${
//                                   ev.confidence >= 0.8
//                                     ? "bg-green-100 text-green-700"
//                                     : ev.confidence >= 0.5
//                                     ? "bg-yellow-100 text-yellow-700"
//                                     : "bg-red-100 text-red-700"
//                                 }`}
//                               >
//                                 {ev.confidence !== null ? ev.confidence.toFixed(2) : "N/A"}
//                               </span>
//                             </td>
//                             <td className="px-6 py-4 text-sm text-gray-600">{ev.evidence_type}</td>
//                           </tr>
//                         ))}
//                       </tbody>
//                     </table>
//                   </div>
//                 </CollapsibleSection>
//               )}

//                 {/* Relevant Tables */}
// {/* ✅ Relevant Tables */}
// {(() => {
//   const tables =
//     response.relevant_tables ||
//     response.reply?.relevant_tables ||
//     [];

//   if (!Array.isArray(tables) || tables.length === 0) return null;

//   return (
//     <CollapsibleSection
//       title={`Relevant Tables (${tables.length})`}
//       expanded={expandedSections.tables}
//       toggle={() => toggleSection("tables")}
//     >
//       <div className="space-y-6 overflow-auto max-h-96 border-t border-gray-100 pt-4">
//         {tables.map((tableData: any, idx: number) => {
//           const rows: Record<string, any>[] = Array.isArray(tableData.table_json)
//             ? tableData.table_json
//             : tableData.table_json
//             ? [tableData.table_json]
//             : [];

//           if (rows.length === 0) return null;
//           const headers: string[] = Object.keys(rows[0] || {});

//           return (
//             <div key={idx} className="overflow-x-auto">
//               <h4 className="font-medium text-gray-900 mb-3">
//                 {tableData.table_name || `Table ${idx + 1}`}
//               </h4>
//               <div className="overflow-x-auto border border-gray-200 rounded-lg">
//                 <table className="min-w-full divide-y divide-gray-200 text-sm">
//                   <thead className="bg-gray-50 sticky top-0">
//                     <tr>
//                       {headers.map((header: string) => (
//                         <th
//                           key={header}
//                           className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
//                         >
//                           {header}
//                         </th>
//                       ))}
//                     </tr>
//                   </thead>
//                   <tbody className="bg-white divide-y divide-gray-200">
//                     {rows.map((row: Record<string, any>, rowIdx: number) => (
//                       <tr key={rowIdx} className="hover:bg-gray-50">
//                         {headers.map((header: string) => (
//                           <td
//                             key={header}
//                             className="px-4 py-2 text-gray-700 whitespace-pre-line"
//                           >
//                             {String(row[header] ?? "")}
//                           </td>
//                         ))}
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             </div>
//           );
//         })}
//       </div>
//     </CollapsibleSection>
//   );
// })()}

// {/* ✅ Relevant Figures */}
// {(() => {
//   const figures =
//     response.relevant_figures ||
//     response.reply?.relevant_figures ||
//     [];

//   if (!Array.isArray(figures) || figures.length === 0) return null;

//   return (
//     <CollapsibleSection
//       title={`Relevant Figures (${figures.length})`}
//       expanded={expandedSections.figures}
//       toggle={() => toggleSection("figures")}
//     >
//       <div className="px-2 pb-6 space-y-6 border-t border-gray-100 pt-4">
//         {figures.map((fig, idx) => {
//           if (!fig) return null;

//           // Determine MIME type
//           let mimeType = "image/png";
//           if (fig.base64_image?.startsWith("/9j/")) {
//             mimeType = "image/jpeg";
//           }

//           // Handle both "data:image/png;base64,..." and plain base64 strings
//           const imageSrc = fig.base64_image?.startsWith("data:")
//             ? fig.base64_image
//             : `data:${mimeType};base64,${fig.base64_image}`;

//           return (
//             <div
//               key={idx}
//               className="space-y-3 border border-gray-200 rounded-lg p-4 bg-white"
//             >
//               <div className="text-sm text-gray-700 space-y-1">
//                 {fig.source && (
//                   <p>
//                     <strong>Source:</strong> {fig.source}
//                   </p>
//                 )}
//                 {fig.item_id && (
//                   <p>
//                     <strong>ID:</strong> {fig.item_id}
//                   </p>
//                 )}
//                 {fig.relevance_score !== undefined && (
//                   <p>
//                     <strong>Relevance Score:</strong> {fig.relevance_score}
//                   </p>
//                 )}
//                 {fig.details && (
//                   <p>
//                     <strong>Details:</strong> {fig.details}
//                   </p>
//                 )}
//               </div>

//               {fig.base64_image && (
//                 <img
//                   src={imageSrc}
//                   alt={`Figure ${idx + 1} - ${fig.item_id}`}
//                   className="w-full max-w-2xl border border-gray-200 rounded-lg object-contain"
//                 />
//               )}
//             </div>
//           );
//         })}
//       </div>
//     </CollapsibleSection>
//   );
// })()}


//             </div>
//           )}
//           {/* Knowledge Graph results */}
//           {mode === "kg" && response && (
//             <div className="space-y-6">
//               {response.suggested_questions && response.suggested_questions.length > 0 && (
//                 <div className="bg-white border border-gray-200 rounded-lg p-6">
//                   <h3 className="font-semibold text-gray-900 mb-4">Suggested Questions</h3>
//                   <div className="flex flex-wrap gap-2">
//                     {response.suggested_questions.map((q: string, idx: number) => (
//                       <button
//                         key={idx}
//                         onClick={() => setQuery(q)}
//                         className="px-3 py-1.5 bg-gray-100 rounded-full text-sm text-gray-700 hover:bg-purple-100 hover:text-purple-700 transition-colors"
//                       >
//                         {q}
//                       </button>
//                     ))}
//                   </div>
//                 </div>
//               )}
//               <div className="bg-white border border-gray-200 rounded-lg p-4">
//                 <svg ref={graphRef} className="w-full h-[600px]" />
//               </div>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }


// "use client";

// import React, { useState, useEffect, useRef } from "react";
// import * as d3 from "d3";
// import { Search, Upload, ChevronUp, ChevronDown } from "lucide-react";
// import ReactMarkdown from "react-markdown";
// import remarkGfm from "remark-gfm";

// // ---------------- Collapsible Section ----------------
// interface CollapsibleSectionProps {
//   title: string;
//   expanded: boolean;
//   toggle: () => void;
//   children: React.ReactNode;
// }

// const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
//   title,
//   expanded,
//   toggle,
//   children,
// }) => {
//   return (
//     <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
//       <button
//         onClick={toggle}
//         className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
//       >
//         <h3 className="font-semibold text-gray-900">{title}</h3>
//         {expanded ? (
//           <ChevronUp size={20} className="text-gray-400" />
//         ) : (
//           <ChevronDown size={20} className="text-gray-400" />
//         )}
//       </button>
//       {expanded && <div className="px-6 pb-6 space-y-2 border-t border-gray-100">{children}</div>}
//     </div>
//   );
// };

// // ---------------- Data Types ----------------
// interface NodeData {
//   id: string;
//   labels: string[] | string;
//   properties: Record<string, any>;
//   relevance_score?: number;
// }

// interface RelationshipData {
//   startNode: string;
//   endNode: string;
//   type: string;
// }

// interface GraphResponse {
//   nodes: NodeData[];
//   relationships: RelationshipData[];
//   suggested_questions?: string[];
// }

// interface GraphNode {
//   id: string;
//   label: string;
//   title: string;
//   details: Record<string, any>;
//   relevance?: number;
// }


// // ---------------- Chatbot Component ----------------
// export default function Chatbot() {
//   const [query, setQuery] = useState("");
//   const [mode, setMode] = useState<"normal" | "kg">("normal");
//   const [response, setResponse] = useState<any>(null);
//   const [imageFile, setImageFile] = useState<File | null>(null);
//   const [loading, setLoading] = useState(false);
//   const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
//     findings: true,
//     evidence: true,
//     tables: false,
//     gaps: false,
//     reasoning: false,
//     figures: false,
//   });

//   const graphRef = useRef<SVGSVGElement | null>(null);

//   // ---------------- Handlers ----------------
//   const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     setImageFile(file);
//   };

//   const handleSubmit = async () => {
//     if (!query.trim()) return;
//     setLoading(true);
//     setResponse(null);

//     try {
//       const endpoint =
//         mode === "kg"
//           ? "https://spaceapps-backend-cpdv.onrender.com/graph_query/"
//           : "https://spaceapps-backend-cpdv.onrender.com/chat/";

//       const formData = new FormData();
//       formData.append(mode === "kg" ? "query" : "message", query);
//       formData.append("userId", "1");
//       if (mode === "normal" && imageFile) formData.append("image", imageFile);

//       const res = await fetch(endpoint, { method: "POST", body: formData });
//       const data = await res.json();
//       setResponse(data);
//     } catch (error) {
//       console.error("Error:", error);
//       setResponse({ error: "Something went wrong." });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const toggleSection = (section: string) => {
//     setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
//   };

//   // ---------------- Graph Rendering ----------------
//   useEffect(() => {
//     if (mode !== "kg" || !response?.nodes || !response?.relationships || !graphRef.current) return;

//     const nodes = response.nodes.map((n: NodeData) => ({
//       id: n.id,
//       label: Array.isArray(n.labels) ? n.labels[0] : n.labels,
//       title: n.properties?.title || n.properties?.name || n.properties?.symbol || n.id,
//       details: n.properties,
//       relevance: n.relevance_score,
//     }));

//     const nodeById: Record<string, any> = {};
//     nodes.forEach((n: GraphNode) => {
//   nodeById[n.id] = n;
// });

//     const links = response.relationships.map((r: any) => ({
//       source: nodeById[r.startNode],
//       target: nodeById[r.endNode],
//       type: r.type,
//     }));

//     const svgEl = graphRef.current!;
//     const width = 900;
//     const height = 600;

//     d3.select(svgEl).selectAll("*").remove();
//     const svg = d3.select<SVGSVGElement, unknown>(svgEl).attr("viewBox", `0 0 ${width} ${height}`);
//     const svgGroup = svg.append("g");

//     const zoom = d3.zoom<SVGSVGElement, unknown>().on("zoom", (event) => {
//       svgGroup.attr("transform", event.transform);
//     });
//     svg.call(zoom as any);

//     const tooltip = d3
//       .select("body")
//       .append("div")
//       .style("position", "absolute")
//       .style("padding", "8px")
//       .style("background", "white")
//       .style("border", "1px solid #e5e7eb")
//       .style("border-radius", "6px")
//       .style("pointer-events", "none")
//       .style("box-shadow", "0 4px 16px rgba(0,0,0,0.08)")
//       .style("font-size", "13px")
//       .style("color", "#111827")
//       .style("max-width", "360px")
//       .style("opacity", "0");

//     const defs = svg.append("defs");
//     defs
//       .append("marker")
//       .attr("id", "arrow")
//       .attr("viewBox", "0 -5 10 10")
//       .attr("refX", 18)
//       .attr("refY", 0)
//       .attr("markerWidth", 7)
//       .attr("markerHeight", 7)
//       .attr("orient", "auto")
//       .append("path")
//       .attr("d", "M0,-5L10,0L0,5")
//       .attr("fill", "#9ca3af");

//     const link = svgGroup
//       .selectAll("line")
//       .data(links)
//       .enter()
//       .append("line")
//       .attr("stroke", "#CBD5E1")
//       .attr("stroke-width", 1.4)
//       .attr("marker-end", "url(#arrow)")
//       .attr("stroke-opacity", 0.9);

//     const node = svgGroup
//       .selectAll("circle")
//       .data(nodes)
//       .enter()
//       .append("circle")
//       .attr("r", (d: any) => (typeof d.relevance === "number" ? Math.min(Math.max(d.relevance, 1), 8) + 6 : 4))
//       .attr("fill", (d: any) => (d.label === "Paper" ? "#7c3aed" : "#10b981"))
//       .attr("stroke", "#fff")
//       .attr("stroke-width", 1.5)
//       .style("cursor", "pointer")
//       .on("mouseover", (event: any, d: any) => {
//         tooltip.transition().duration(150).style("opacity", 1);
//         tooltip
//           .html(`<div>
//             <strong>${escapeHtml(d.title)}</strong><br/>
//             <small>${escapeHtml(String(d.label || ""))}</small>
//             <div>${Object.entries(d.details)
//               .slice(0, 4)
//               .map(([k, v]) => `<div><strong>${k}:</strong> ${escapeHtml(String(v))}</div>`)
//               .join("")}</div>
//           </div>`)
//           .style("left", event.pageX + 12 + "px")
//           .style("top", event.pageY - 28 + "px");
//       })
//       .on("mousemove", (event: any) => tooltip.style("left", event.pageX + 12 + "px").style("top", event.pageY - 28 + "px"))
//       .on("mouseout", () => tooltip.transition().duration(120).style("opacity", 0));

//     const label = svgGroup
//       .selectAll("text")
//       .data(nodes)
//       .enter()
//       .append("text")
//       .text((d: any) => shortenLabel(d.title, 40))
//       .attr("font-size", 11)
//       .attr("fill", "#111827")
//       .attr("dy", "0.35em")
//       .attr("dx", 10)
//       .style("pointer-events", "none");

//     const simulation = d3
//       .forceSimulation(nodes as any)
//       .force(
//         "link",
//         d3
//           .forceLink(links as any)
//           .id((d: any) => d.id)
//           .distance(120)
//           .strength(1)
//       )
//       .force("charge", d3.forceManyBody().strength(-280))
//       .force("center", d3.forceCenter(width / 2, height / 2))
//       .force("collision", d3.forceCollide().radius((d: any) => 20))
//       .on("tick", () => {
//         link.attr("x1", (d: any) => d.source.x)
//           .attr("y1", (d: any) => d.source.y)
//           .attr("x2", (d: any) => d.target.x)
//           .attr("y2", (d: any) => d.target.y);

//         node.attr("cx", (d: any) => d.x).attr("cy", (d: any) => d.y);
//         label.attr("x", (d: any) => d.x).attr("y", (d: any) => d.y);
//       });

//     node.call(
//       d3.drag<any, any>()
//         .on("start", (event: any, d: any) => { if (!event.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
//         .on("drag", (event: any, d: any) => { d.fx = event.x; d.fy = event.y; })
//         .on("end", (event: any, d: any) => { if (!event.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; })
//     );

//     function shortenLabel(str: string, n = 30) {
//       return str.length > n ? str.slice(0, n - 1) + "…" : str;
//     }

//     function escapeHtml(unsafe: string) {
//       return String(unsafe)
//         .replace(/&/g, "&amp;")
//         .replace(/</g, "&lt;")
//         .replace(/>/g, "&gt;")
//         .replace(/"/g, "&quot;")
//         .replace(/'/g, "&#039;");
//     }

//     return () => {
//       simulation.stop();
//       tooltip.remove();
//       d3.select(svgEl).selectAll("*").remove();
//     };
//   }, [response, mode]);

//   // ---------------- JSX ----------------
//   return (
//     <div
//       className="h-screen flex flex-col p-4 md:p-8"
//       style={{ background: "#000", fontFamily: "'Mona Sans', sans-serif", color: "#fff" }}
//     > 
//       {/* Header & Mode Toggle */}
//        <div style={{background: "#000" }}>
//         <div className="mb-2 " style={{textAlign: "left", maxWidth: '100%', margin: "0 auto 1.5rem auto"}}>
//           <h1
//             style={{
//               fontFamily: 'Metrophobic, sans-serif',
//               fontWeight: 400,
//               fontSize: '2.5rem',
//               background: "linear-gradient(90deg,#3b82f6,#a855f7)",
//               backgroundClip: 'text',
//               WebkitBackgroundClip: 'text',
//               color: 'transparent',
//               WebkitTextFillColor: 'transparent',
//               margin: 0,
//               letterSpacing: '.07em',
//               display: 'block',
//             }}
//           >
//             NASA Research Assistant
//           </h1>
//           <div style={{
//             fontFamily: 'Mona Sans, sans-serif',
//             fontWeight: 400,
//             color: '#a1a1aa',
//             marginTop: '0.5rem'
//           }}>
//             Ask science questions or search the space knowledge base
//           </div>
//         </div>
//         {/* Mode Toggle Pills */}
//         <div style={{ display: "flex", gap: ".7rem" , flexDirection:"row-reverse",marginBottom: "1.5rem" }}>
//           <button
//             style={{
//               padding: "0.4rem 1.1rem",
//               color: mode === "kg" ? "#fff" : "#8b97a6",
//               fontWeight: 600,
//               background: mode === "kg"
//                 ? "linear-gradient(90deg,#3b82f6,#a855f7)"
//                 : "transparent",
//               border: "2px solid #fff",
//               borderRadius: 16,
//               fontFamily: "Mona Sans, sans-serif",
//               fontSize: ".97rem",
//               transition: "all .18s"
//             }}
//             onClick={() => setMode("kg")}
//           >
//             Knowledge Graph
//           </button>
//            <button
//             style={{
//               padding: "0.4rem 1.1rem",
//               color: mode === "normal" ? "#fff" : "#8b97a6",
//               fontWeight: 600,
//               background: mode === "normal"
//                 ? "linear-gradient(90deg,#3b82f6,#a855f7)"
//                 : "transparent",
//               border: "2px solid #fff",
//               borderRadius: 16,
//               fontFamily: "Mona Sans, sans-serif",
//               fontSize: ".97rem",
//               transition: "all .18s"
//             }}
//             onClick={() => setMode("normal")}
//           >
//             Normal Mode
//           </button>
//         </div>
//       </div>

//       {/* Main Scrollable Area */}
//       <div  style={{
//           width: "100%",
//           background: "#000",
//           borderTop: "1px solid #232838",
//           padding: "1.2rem 1.5rem",
//           position: "sticky",
//           bottom: 0,
//           left: 0,
//           zIndex: 22,
//           maxWidth: 860,
//           margin: "0 auto"
//         }}>
//         {/* Query Input */}
//         <div>
//           <textarea
//           style={{
//               flex: 1,
//               minHeight: "46px",
//               maxHeight: "130px",
//               resize: "none",
//               borderRadius: "16px",
//               border: "2px solid white",
//               background: "transparent",
//               padding: "0.85rem 1.3rem",
//               color: "white",
//               fontFamily: "Mona Sans, sans-serif",
//               fontSize: "1.05rem",
//               outline: "none",
//               lineHeight: "1.5",
//               boxShadow: "none",
//               width: "100%",
//           }}
//             value={query}
//             onChange={(e) => setQuery(e.target.value)}
//             placeholder={mode === "kg" ? "Enter a graph query..." : "Ask a NASA question..."}
//             rows={2}
//             onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
//             disabled={loading}
//           />
//           <div className="flex gap-2 mt-2">
//             <button
//               onClick={handleSubmit}
//               disabled={loading || !query.trim()}
//               style={{
//               borderRadius: "16px",          // pill shape with nice radius
//     background: "linear-gradient(90deg,#3b82f6,#a855f7)", // gradient background
//     width: "80px",                // expanded width for pill button
//     height: "46px",               // fixed height as input
//     display: "flex",
//     justifyContent: "center",
//     alignItems: "center",
//     cursor: loading || !query.trim() ? "not-allowed" : "pointer",
//     opacity: loading || !query.trim() ? 0.6 : 1,
//     border: "none",
//     padding: 0, // no padding as width and height are fixed
//             }}
//             >
//               <Search color="white" />
//             </button>
//             {mode === "normal" && (
//               <label className="flex items-center cursor-pointer">
//                 <Upload size={20} />
//                 <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
//               </label>
//             )}
//           </div>
//         </div>

//         {/* Loading */}
//         {loading && <div className="text-gray-400">Thinking...</div>}

//         {/* Response Rendering */}
//         {mode === "normal" && response?.reply && (
//           <div className="space-y-4">
//             {response.reply.answer && <div className="bg-white text-black p-4 rounded-lg"><ReactMarkdown remarkPlugins={[remarkGfm]}>{response.reply.answer}</ReactMarkdown></div>}
//             {response.reply.reasoning && <CollapsibleSection title="Reasoning" expanded={expandedSections.reasoning} toggle={() => toggleSection("reasoning")}><p className="text-black">{response.reply.reasoning}</p></CollapsibleSection>}
//             {response.reply.key_findings?.length > 0 && <CollapsibleSection title="Key Findings" expanded={expandedSections.findings} toggle={() => toggleSection("findings")}><ul>{response.reply.key_findings.map((kf: string, idx: number) => <li key={idx}>{kf}</li>)}</ul></CollapsibleSection>}
//             {/* Evidence, Tables, Figures render here similarly */}
//           </div>
//         )}

//         {/* Knowledge Graph Rendering */}
//         {mode === "kg" && response && (
//           <div className="space-y-4">
//             {response.suggested_questions?.length > 0 && (
//               <div className="bg-white text-black p-4 rounded-lg">
//                 <h3 className="font-semibold mb-2">Suggested Questions</h3>
//                 <div className="flex flex-wrap gap-2">
//                   {response.suggested_questions.map((q: string, idx: number) => (
//                     <button key={idx} onClick={() => setQuery(q)} className="px-2 py-1 bg-gray-200 rounded-full text-sm">{q}</button>
//                   ))}
//                 </div>
//               </div>
//             )}
//             <div className="bg-white rounded-lg p-2">
//               <svg ref={graphRef} className="w-full h-[600px]" />
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }


// "use client";

// import React, { useState, useEffect, useRef } from "react";
// import * as d3 from "d3";
// import { Search, Upload, ChevronUp, ChevronDown } from "lucide-react";
// import ReactMarkdown from "react-markdown";
// import remarkGfm from "remark-gfm";

// interface CollapsibleSectionProps {
//   title: string;
//   expanded: boolean;
//   toggle: () => void;
//   children: React.ReactNode;
// }

// const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
//   title,
//   expanded,
//   toggle,
//   children,
// }) => {
//   return (
//     <div
//       style={{
//         background: "transparent",
//         border: "2px solid #fff",
//         borderRadius: "20px",
//         overflow: "hidden",
//         marginBottom: "1rem",
//       }}
//     >
//       <button
//         onClick={toggle}
//         style={{
//           width: "100%",
//           padding: "1rem 1.5rem",
//           display: "flex",
//           alignItems: "center",
//           justifyContent: "space-between",
//           background: "transparent",
//           border: "none",
//           color: "#fff",
//           cursor: "pointer",
//           fontFamily: "Mona Sans, sans-serif",
//         }}
//       >
//         <h3 style={{ fontWeight: 600, margin: 0 }}>{title}</h3>
//         {expanded ? (
//           <ChevronUp size={20} color="#8b97a6" />
//         ) : (
//           <ChevronDown size={20} color="#8b97a6" />
//         )}
//       </button>
//       {expanded && (
//         <div style={{ padding: "0 1.5rem 1.5rem", borderTop: "1px solid #333" }}>{children}</div>
//       )}
//     </div>
//   );
// };

// interface NodeData {
//   id: string;
//   labels: string[] | string;
//   properties: Record<string, any>;
//   relevance_score?: number;
// }

// interface RelationshipData {
//   startNode: string;
//   endNode: string;
//   type: string;
// }

// interface GraphResponse {
//   nodes: NodeData[];
//   relationships: RelationshipData[];
//   suggested_questions?: string[];
// }
// interface LinkObject {
//   id: string;
//   source: any;
//   target: any;
//   type: string;
// }

// export default function Chatbot() {
//   const [query, setQuery] = useState("");
//   const [mode, setMode] = useState<"normal" | "kg">("normal");
//   const [response, setResponse] = useState<any>(null);
//   const [imageFile, setImageFile] = useState<File | null>(null);
//   const [loading, setLoading] = useState(false);
//   const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
//     findings: false,
//     evidence: false,
//     tables: false,
//     gaps: false,
//     reasoning: false,
//     figures: false,
//   });

//   const [selectedNode, setSelectedNode] = useState<any>(null);
//   const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

//   const graphRef = useRef<SVGSVGElement | null>(null);

//   const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     setImageFile(file);
//   };

//   const handleSubmit = async () => {
//     if (!query.trim()) return;
//     setLoading(true);
//     setResponse(null);

//     try {
//       const endpoint =
//         mode === "kg"
//           ? "https://spaceapps-backend-cpdv.onrender.com/graph_query/"
//           : "https://spaceapps-backend-cpdv.onrender.com/chat/";

//       const formData = new FormData();
//       formData.append(mode === "kg" ? "query" : "message", query);
//       formData.append("userId", "1");
//       if (mode === "normal" && imageFile) formData.append("image", imageFile);

//       const res = await fetch(endpoint, { method: "POST", body: formData });
//       const data = await res.json();
      
      
//       console.log("Response Data:", data);
//       setResponse(data);
//       setQuery("");
//       setImageFile(null);
//       setSelectedNode(null);
//     } catch (error) {
//       console.error("Error:", error);
//       setResponse({ error: "Something went wrong." });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const toggleSection = (section: string) => {
//     setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
//   };

//   const globalTextStyle: React.CSSProperties = {
//     color: "#e5e7eb",
//     fontFamily: "Mona Sans, sans-serif",
//     fontSize: "1rem",
//     lineHeight: 1.75,
//     whiteSpace: "pre-line",
//     margin: 0,
//   };

//   useEffect(() => {
//     if (mode !== "kg" || !response?.nodes || !response?.relationships || !graphRef.current) return;

//     // Prepare nodes and links
//     const nodes = response.nodes.map((n: NodeData) => ({
//       id: n.id,
//       label: Array.isArray(n.labels) ? n.labels[0] : n.labels,
//       title: n.properties?.title || n.properties?.name || n.properties?.symbol || n.id,
//       details: n.properties,
//       relevance: n.relevance_score,
//     }));

//     const nodeById: Record<string, any> = {};
//     nodes.forEach((n: any) => (nodeById[n.id] = n));

//     // Map link objects to reference node objects, not just ids
//     const linkObjects: LinkObject[] = response.relationships.map((r: any, i: number) => ({
//       source: nodeById[r.startNode],
//       target: nodeById[r.endNode],
//       type: r.type,
//       id: `link-${i}`,
//     }));

//     // D3 rendering
//     const svgEl = graphRef.current!;
//     const width = svgEl.clientWidth || 900;
//     const height = svgEl.clientHeight || 600;

//     // Clear
//     d3.select(svgEl).selectAll("*").remove();

//     const svg = d3.select<SVGSVGElement, unknown>(svgEl).attr("viewBox", `0 0 ${Math.max(width, 900)} ${Math.max(height, 600)}`);
//     svg.append("rect").attr("width", "100%").attr("height", "100%").attr("fill", "transparent");

//     const svgGroup = svg.append("g");

//     // Zoom
//     const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.1, 3]).on("zoom", (event) => {
//       svgGroup.attr("transform", event.transform);
//     });
//     svg.call(zoom as any);

//     // Tooltip
//     const tooltip = d3
//       .select("body")
//       .append("div")
//       .style("position", "absolute")
//       .style("padding", "8px")
//       .style("background", "#1f2937")
//       .style("border", "1px solid #374151")
//       .style("border-radius", "6px")
//       .style("pointer-events", "none")
//       .style("box-shadow", "0 4px 16px rgba(0,0,0,0.3)")
//       .style("font-size", "13px")
//       .style("color", "#e5e7eb")
//       .style("max-width", "360px")
//       .style("opacity", "0");

//     const defs = svg.append("defs");
//     defs
//       .append("marker")
//       .attr("id", "arrow")
//       .attr("viewBox", "0 -6 12 12")
//       .attr("refX", 22)
//       .attr("refY", 0)
//       .attr("markerWidth", 10)
//       .attr("markerHeight", 10)
//       .attr("orient", "auto")
//       .append("path")
//       .attr("d", "M0,-6L12,0L0,6")
//       .attr("fill", "#9ca3af");

//     const linkGroup = svgGroup.append("g").attr("class", "links");
//     const nodeGroup = svgGroup.append("g").attr("class", "nodes");
//     const labelGroup = svgGroup.append("g").attr("class", "link-labels");

//     // Draw curved links as paths
//     const link = linkGroup
//       .selectAll("path")
//       .data(linkObjects)
//       .enter()
//       .append("path")
//       .attr("fill", "none")
//       .attr("stroke", "#9ca3af")
//       .attr("stroke-width", 2)
//       .attr("stroke-opacity", 0.85)
//       .attr("marker-end", "url(#arrow)")
//       .attr("class", (d: any) => `link-${d.id}`)
//       .style("mix-blend-mode", "normal");

//     // link labels - show relationship type at midpoint
//     const linkLabel = labelGroup
//       .selectAll("text")
//       .data(linkObjects)
//       .enter()
//       .append("text")
//       .attr("font-size", 11)
//       .attr("fill", "#cbd5e1")
//       .attr("pointer-events", "none")
//       .attr("text-anchor", "middle")
//       .text((d: any) => (d.type ? d.type : ""));

//     // Node circles
//     const node = nodeGroup
//       .selectAll("g")
//       .data(nodes)
//       .enter()
//       .append("g")
//       .attr("class", (d: any) => `node-${d.id}`)
//       .style("cursor", "pointer");

//     node
//       .append("circle")
//       .attr("r", (d: any) => (typeof d.relevance === "number" ? Math.min(Math.max(d.relevance, 1), 8) + 8 : 12))
//       .attr("fill", (d: any) => (d.label === "Paper" ? "#3b82f6" : "#10b981"))
//       .attr("stroke", "#ffffff")
//       .attr("stroke-width", 2);

//     node
//       .append("text")
//       .text((d: any) => (d.title && d.title.length > 30 ? d.title.slice(0, 29) + "…" : d.title))
//       .attr("dx", 14)
//       .attr("dy", "0.35em")
//       .attr("font-size", 11)
//       .attr("fill", "#e5e7eb")
//       .style("pointer-events", "none");

//     // Simulation
//     const simulation = d3
//       .forceSimulation(nodes as any)
//       .force("link", d3.forceLink(linkObjects as any).id((d: any) => d.id).distance(120).strength(1))
//       .force("charge", d3.forceManyBody().strength(-280))
//       .force("center", d3.forceCenter(Math.max(width, 900) / 2, Math.max(height, 600) / 2))
//       .force("collision", d3.forceCollide().radius(30))
//       .alpha(0.9)
//       .on("tick", ticked);

//     // Dragging handlers
//     node.call(
//       d3
//         .drag<any, any>()
//         .on("start", (event: any, d: any) => {
//           if (!event.active) simulation.alphaTarget(0.3).restart();
//           d.fx = d.x;
//           d.fy = d.y;
//         })
//         .on("drag", (event: any, d: any) => {
//           d.fx = event.x;
//           d.fy = event.y;
//         })
//         .on("end", (event: any, d: any) => {
//           if (!event.active) simulation.alphaTarget(0);
//           d.fx = null;
//           d.fy = null;
//         })
//     );

//     // Hover/tooltip handlers for nodes
//     node
//       .on("mouseover", (event: any, d: any) => {
//         tooltip.transition().duration(120).style("opacity", 1);
//         const escapeHtml = (unsafe: string) =>
//           String(unsafe)
//             .replace(/&/g, "&amp;")
//             .replace(/</g, "&lt;")
//             .replace(/>/g, "&gt;")
//             .replace(/"/g, "&quot;")
//             .replace(/'/g, "&#039;");
//         tooltip
//           .html(
//             `<div style="max-width:360px"><strong>${escapeHtml(d.title)}</strong><br/><small>${escapeHtml(
//               String(d.label || "")
//             )}</small><div style="margin-top:6px">${Object.entries(d.details || {})
//               .slice(0, 4)
//               .map(([k, v]) => `<div><strong>${escapeHtml(k)}:</strong> ${escapeHtml(String(v))}</div>`)
//               .join("")}</div></div>`
//           )
//           .style("left", event.pageX + 12 + "px")
//           .style("top", event.pageY - 28 + "px");

//         setHoveredNodeId(d.id);
//         highlightNeighborhood(d.id);
//       })
//       .on("mousemove", (event: any) => {
//         tooltip.style("left", event.pageX + 12 + "px").style("top", event.pageY - 28 + "px");
//       })
//       .on("mouseout", () => {
//         tooltip.transition().duration(120).style("opacity", 0);
//         setHoveredNodeId(null);
//         resetHighlight();
//       })
//       .on("click", (event: any, d: any) => {
//         setSelectedNode(d);
//         const transform = d3.zoomTransform(svg.node() as any);
//         const scale = transform.k;
//         // Centering calculation preserved as in the source
//         svg
//           .transition()
//           .duration(600)
//           .call(zoom.transform as any, d3.zoomIdentity.translate(width / 2 - d.x * 1.2, height / 2 - d.y * 1.2).scale(1.2));
//         highlightNeighborhood(d.id, true);
//       });

//     // Helper to highlight a node and its neighbors (optionally keep highlight on click)
//     function highlightNeighborhood(nodeId: string, persistent = false) {
//       const connectedNodes = new Set<string>();
//       const connectedLinks = new Set<string>();
//       linkObjects.forEach((lk: any) => {
//         if (lk.source.id === nodeId || lk.target.id === nodeId) {
//           connectedLinks.add(lk.id);
//           connectedNodes.add(lk.source.id);
//           connectedNodes.add(lk.target.id);
//         }
//       });
//       link.each(function (d: any) {
//         const path = d3.select(this);
//         if (connectedLinks.has(d.id)) {
//           path.attr("stroke", "#60a5fa").attr("stroke-width", 3).attr("stroke-opacity", 1);
//         } else {
//           path.attr("stroke", "#6b7280").attr("stroke-width", 1).attr("stroke-opacity", 0.2);
//         }
//       });
//       node.each(function (d: any) {
//         const g = d3.select(this);
//         const circle = g.select("circle");
//         if (connectedNodes.has(d.id)) {
//           circle.attr("stroke", "#fff").attr("stroke-width", d.id === nodeId ? 3 : 2);
//           circle.attr("fill", d.id === nodeId ? "#f97316" : circle.attr("fill"));
//         } else {
//           circle.attr("stroke", "#999").attr("stroke-width", 1);
//         }
//       });
//       linkLabel.attr("fill", (d: any) => (connectedLinks.has(d.id) ? "#c7d2fe" : "#374151"));
//     }

//     function resetHighlight() {
//       link.attr("stroke", "#9ca3af").attr("stroke-width", 2).attr("stroke-opacity", 0.85);
//       node.select("circle").attr("stroke", "#fff").attr("stroke-width", 2);
//       linkLabel.attr("fill", "#cbd5e1");
//     }

//     // Tick function for simulation
//     function ticked() {
//       link.attr("d", (d: any) => {
//         if (!d.source || !d.target) return "";
//         const sx = d.source.x;
//         const sy = d.source.y;
//         const tx = d.target.x;
//         const ty = d.target.y;
//         const dx = tx - sx;
//         const dy = ty - sy;
//         // control point for curvature
//         const cx = sx + dx / 2 - dy * 0.12;
//         const cy = sy + dy / 2 + dx * 0.12;
//         return `M${sx},${sy} Q${cx},${cy} ${tx},${ty}`;
//       });

//       // position link labels at midpoint of curve
//       linkLabel.attr("transform", (d: any) => {
//         if (!d.source || !d.target) return "";
//         const sx = d.source.x;
//         const sy = d.source.y;
//         const tx = d.target.x;
//         const ty = d.target.y;
//         const dx = tx - sx;
//         const dy = ty - sy;
//         const cx = sx + dx / 2 - dy * 0.12;
//         const cy = sy + dy / 1.9 + dx * 0.12;
//         return `translate(${cx},${cy})`;
//       });

//       // node group position
//       node.attr("transform", (d: any) => `translate(${d.x},${d.y})`);
//     }

//     // cleanup on unmount or change
//     return () => {
//       simulation.stop();
//       tooltip.remove();
//       d3.select(svgEl).selectAll("*").remove();
//     };
//   }, [response, mode])

//   return (
//     <div
//       style={{
//         background: "#000",
//         fontFamily: "'Mona Sans', sans-serif",
//         color: "#fff",
//         height: "100vh",
//         display: "flex",
//         flexDirection: "column",
//       }}
//     >
//       <div style={{ background: "#000", padding: "2rem 1.5rem 1rem" }}>
//         <div style={{ textAlign: "left", maxWidth: "860px", margin: "0 auto 1.5rem auto" }}>
//           <h1
//             style={{
//               fontFamily: "Metrophobic, sans-serif",
//               fontWeight: 400,
//               fontSize: "2.5rem",
//               background: "linear-gradient(90deg,#3b82f6,#a855f7)",
//               backgroundClip: "text",
//               WebkitBackgroundClip: "text",
//               color: "transparent",
//               WebkitTextFillColor: "transparent",
//               margin: 0,
//               letterSpacing: ".07em",
//             }}
//           >
//             NASA Research Assistant
//           </h1>
//           <div style={{ fontFamily: "Mona Sans, sans-serif", fontWeight: 400, color: "#a1a1aa", marginTop: "0.5rem" }}>
//             Ask science questions or search the space knowledge base
//           </div>
//         </div>
//         <div style={{ display: "flex", gap: ".7rem", flexDirection: "row-reverse", maxWidth: "860px", margin: "0 auto" }}>
//           <button
//             style={{
//               padding: "0.4rem 1.1rem",
//               color: mode === "kg" ? "#fff" : "#8b97a6",
//               fontWeight: 600,
//               background: mode === "kg" ? "linear-gradient(90deg,#3b82f6,#a855f7)" : "transparent",
//               border: "2px solid #fff",
//               borderRadius: 16,
//               fontFamily: "Mona Sans, sans-serif",
//               fontSize: ".97rem",
//               transition: "all .18s",
//               cursor: "pointer",
//             }}
//             onClick={() => setMode("kg")}
//           >
//             Knowledge Graph
//           </button>
//           <button
//             style={{
//               padding: "0.4rem 1.1rem",
//               color: mode === "normal" ? "#fff" : "#8b97a6",
//               fontWeight: 600,
//               background: mode === "normal" ? "linear-gradient(90deg,#3b82f6,#a855f7)" : "transparent",
//               border: "2px solid #fff",
//               borderRadius: 16,
//               fontFamily: "Mona Sans, sans-serif",
//               fontSize: ".97rem",
//               transition: "all .18s",
//               cursor: "pointer",
//             }}
//             onClick={() => setMode("normal")}
//           >
//             Normal Mode
//           </button>
//         </div>
//       </div>

//       <div
//         style={{
//           flex: 1,
//           overflowY: "auto",
//           overflowX: "hidden",
//           padding: "1rem 1.5rem",
//           maxWidth: "860px",
//           width: "100%",
//           margin: "0 auto",
//           paddingBottom: "10rem",
//         }}
//       >
//         {loading && (
//           <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", color: "#a1a1aa", padding: "2rem" }}>
//             <div style={{ width: "1.25rem", height: "1.25rem", border: "2px solid #374151", borderTopColor: "#3b82f6", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
//             <span>Thinking...</span>
//           </div>
//         )}

//         {mode === "normal" && response?.reply && (
//           <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
//             {response.reply.answer && (
//               <div style={{ background: "transparent", border: "2px solid #fff", borderRadius: "20px", padding: "1.5rem", color: "#fff" }}>
//                 <div style={{ ...globalTextStyle, marginBottom: "0.75rem" }}>
//                   <ReactMarkdown remarkPlugins={[remarkGfm]}>{response.reply.answer}</ReactMarkdown>
//                 </div>
//               </div>
//             )}

//             {response.reply.reasoning && (
//               <CollapsibleSection title="Reasoning" expanded={expandedSections.reasoning} toggle={() => toggleSection("reasoning")}>
//                 <p style={{ color: "#e5e7eb", lineHeight: "1.8", whiteSpace: "pre-line", margin: 0 }}>{response.reply.reasoning}</p>
//               </CollapsibleSection>
//             )}

//             {response.reply.key_findings?.length > 0 && (
//               <CollapsibleSection title="Key Findings" expanded={expandedSections.findings} toggle={() => toggleSection("findings")}>
//                 <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
//                   {response.reply.key_findings.map((kf: string, idx: number) => (
//                     <li key={idx} style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem", alignItems: "flex-start" }}>
//                       <span style={{ width: "0.6rem", height: "0.6rem", background: "#3b82f6", borderRadius: "50%", marginTop: "0.4rem", flexShrink: 0 }} />
//                       <p style={{ color: "#e5e7eb", margin: 0, lineHeight: "1.6" }}>{kf}</p>
//                     </li>
//                   ))}
//                 </ul>
//               </CollapsibleSection>
//             )}

//             {response.reply.knowledge_gaps?.length > 0 && (
//               <CollapsibleSection title="Knowledge Gaps" expanded={expandedSections.gaps} toggle={() => toggleSection("gaps")}>
//                 <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
//                   {response.reply.knowledge_gaps.map((kf: string, idx: number) => (
//                     <li key={idx} style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem", alignItems: "flex-start" }}>
//                       <span style={{ width: "0.6rem", height: "0.6rem", background: "#3b82f6", borderRadius: "50%", marginTop: "0.4rem", flexShrink: 0 }} />
//                       <p style={{ color: "#e5e7eb", margin: 0, lineHeight: "1.6" }}>{kf}</p>
//                     </li>
//                   ))}
//                 </ul>
//               </CollapsibleSection>
//             )}

//             {/* Evidence Summary - table, scrollable */}
//             {response.reply.evidence_summary && (
//               <CollapsibleSection title="Evidence Summary" expanded={expandedSections.evidence} toggle={() => toggleSection("evidence")}>
//                 <div style={{ maxHeight: "350px", overflowY: "auto", overflowX: "auto", backgroundColor: "#0f1724", borderRadius: "8px", padding: "1rem", marginTop: "0.5rem" }}>
//                   {Array.isArray(response.reply.evidence_summary) && response.reply.evidence_summary.length > 0 && typeof response.reply.evidence_summary[0] === "object" ? (
//                     <table style={{ width: "100%", borderCollapse: "collapse", color: "#e5e7eb", fontFamily: "Mona Sans, sans-serif", fontSize: "0.95rem" }}>
//                       <thead>
//                         <tr>
//                           {Object.keys(response.reply.evidence_summary[0]).map((key) => (
//                             <th key={key} style={{ borderBottom: "1px solid #24303a", textAlign: "left", padding: "0.75rem", color: "#93c5fd", fontWeight: 600, textTransform: "capitalize" }}>
//                               {key.replace(/_/g, " ")}
//                             </th>
//                           ))}
//                         </tr>
//                       </thead>
//                       <tbody>
//                         {response.reply.evidence_summary.map((row: any, i: number) => (
//                           <tr key={i}>
//                             {Object.values(row).map((val: any, j: number) => (
//                               <td key={j} style={{ borderBottom: "1px solid #111827", padding: "0.75rem", verticalAlign: "top", color: "#f1f5f9", lineHeight: "1.6" }}>
//                                 {typeof val === "object" ? JSON.stringify(val, null, 2) : String(val)}
//                               </td>
//                             ))}
//                           </tr>
//                         ))}
//                       </tbody>
//                     </table>
//                   ) : (
//                     <p style={{ color: "#e5e7eb", lineHeight: "1.7", whiteSpace: "pre-line", fontSize: "0.95rem", margin: "0.5rem 0" }}>
//                       {String(response.reply.evidence_summary)}
//                     </p>
//                   )}
//                 </div>
//               </CollapsibleSection>
//             )}

//   {/* ✅ Relevant Tables */}
// {(() => {
//   const tables =
//     response.relevant_tables ||
//     response.reply?.relevant_tables ||
//     [];

//   if (!Array.isArray(tables) || tables.length === 0) return null;

//   return (
//     <CollapsibleSection
//       title={`Relevant Tables (${tables.length})`}
//       expanded={expandedSections.tables}
//       toggle={() => toggleSection("tables")}
//     >
//       <div style={{
//         maxHeight: "350px",
//         overflowY: "auto",
//         overflowX: "auto",
//         backgroundColor: "#0f1724",
//         borderRadius: "8px",
//         padding: "1rem",
//         marginTop: "0.5rem"
//       }}>
//         {tables.map((tableData: any, idx: number) => {
//           const rows: Record<string, any>[] = Array.isArray(tableData.table_json)
//             ? tableData.table_json
//             : tableData.table_json
//             ? [tableData.table_json]
//             : [];
//           if (rows.length === 0) return null;
//           const headers: string[] = Object.keys(rows[0] || {});

//           return (
//             <div key={idx} style={{ marginBottom: "2rem" }}>
//               <h4 style={{ fontWeight: 600, color: "#93c5fd", marginBottom: "0.75rem" }}>
//                 {tableData.table_name || `Table ${idx + 1}`}
//               </h4>
//               <table style={{
//                 width: "100%",
//                 borderCollapse: "collapse",
//                 color: "#e5e7eb",
//                 fontFamily: "Mona Sans, sans-serif",
//                 fontSize: "0.95rem"
//               }}>
//                 <thead>
//                   <tr>
//                     {headers.map((header: string) => (
//                       <th
//                         key={header}
//                         style={{
//                           borderBottom: "1px solid #24303a",
//                           textAlign: "left",
//                           padding: "0.75rem",
//                           color: "#93c5fd",
//                           fontWeight: 600,
//                           textTransform: "capitalize"
//                         }}
//                       >
//                         {header.replace(/_/g, " ")}
//                       </th>
//                     ))}
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {rows.map((row: Record<string, any>, rowIdx: number) => (
//                     <tr key={rowIdx}>
//                       {headers.map((header: string) => (
//                         <td
//                           key={header}
//                           style={{
//                             borderBottom: "1px solid #111827",
//                             padding: "0.75rem",
//                             verticalAlign: "top",
//                             color: "#f1f5f9",
//                             lineHeight: "1.6"
//                           }}
//                         >
//                           {String(row[header] ?? "")}
//                         </td>
//                       ))}
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           );
//         })}
//       </div>
//     </CollapsibleSection>
//   );
// })()}


// {/* ✅ Relevant Figures */}
// {(() => {
//   const figures =
//     response.relevant_figures ||
//     response.reply?.relevant_figures ||
//     [];
//   if (!Array.isArray(figures) || figures.length === 0) return null;

//   return (
//     <CollapsibleSection
//       title={`Relevant Figures (${figures.length})`}
//       expanded={expandedSections.figures}
//       toggle={() => toggleSection("figures")}
//     >
//       <div style={{
//         maxHeight: "350px",
//         overflowY: "auto",
//         overflowX: "auto",
//         backgroundColor: "#0f1724",
//         borderRadius: "8px",
//         padding: "1rem",
//         marginTop: "0.5rem",
//         display: "grid",
//         gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
//         gap: "1rem"
//       }}>
//         {figures.map((fig, idx) => {
//           if (!fig) return null;
//           // Determine MIME type for base64
//           let mimeType = "image/png";
//           if (fig.base64_image?.startsWith("/9j/")) mimeType = "image/jpeg";
//           const imageSrc = fig.base64_image?.startsWith("data:")
//             ? fig.base64_image
//             : `data:${mimeType};base64,${fig.base64_image}`;

//           return (
//             <div key={idx} style={{
//               border: "1px solid #172033",
//               borderRadius: 12,
//               overflow: "hidden",
//               background: "#071024",
//               padding: 8
//             }}>
//               <div style={{ marginBottom: 8, color: "#9ca3af", fontSize: 12 }}>
//                 {fig.source && <div><strong>Source:</strong> {fig.source}</div>}
//                 {fig.item_id && <div><strong>ID:</strong> {fig.item_id}</div>}
//                 {fig.relevance_score !== undefined && <div><strong>Relevance Score:</strong> {fig.relevance_score}</div>}
//                 {fig.details && <div><strong>Details:</strong> {fig.details}</div>}
//               </div>
//               {fig.base64_image && (
//                 <img
//                   src={imageSrc}
//                   alt={`Figure ${idx + 1} - ${fig.item_id}`}
//                   style={{
//                     width: "100%",
//                     height: "auto",
//                     display: "block",
//                     borderRadius: 8
//                   }}
//                 />
//               )}
//               <div style={{ marginTop: 8, color: "#9ca3af", fontSize: 12 }}>{`Figure ${idx + 1}`}</div>
//             </div>
//           );
//         })}
//       </div>
//     </CollapsibleSection>
//   );
// })()}


//             </div>
//           )}
//         {/* Knowledge Graph block (SVG) */}
         
// {mode === "kg" && response && (
//   <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
//     <div
//       style={{
//         background: "transparent",
//         border: "2px solid #fff",
//         borderRadius: "20px",
//         padding: "1rem",
//         position: "relative",
//         marginBottom: "1rem"
//       }}
//     >
//       <svg
//         ref={graphRef}
//         style={{ width: "100%", height: "600px", borderRadius: 12 }}
//       />
//       {response.summary && (
//         <div
//           style={{
//             marginTop: "1.5rem",
//             color: "#e5e7eb",
//             background: "#0f1724",
//             borderRadius: "10px",
//             padding: "1rem",
//             fontSize: "1.07rem",
//             fontFamily: "Mona Sans, sans-serif"
//           }}
//         >
//           <div
//             style={{
//               fontWeight: 600,
//               color: "#93c5fd",
//               marginBottom: "0.5rem"
//             }}
//           >
//             Summary
//           </div>
//           <div>
//             <strong>Node Count:</strong>{" "}
//             {response.summary.node_count ?? 0}
//             <br />
//             <strong>Relationship Count:</strong>{" "}
//             {response.summary.relationship_count ?? 0}
//             <br />
//             <strong>Node Types:</strong>{" "}
//             {Array.isArray(response.summary.node_types) &&
//             response.summary.node_types.length > 0
//               ? response.summary.node_types.join(", ")
//               : "None"}
//           </div>
//         </div>
//       )}
//     </div>

//     {response.suggested_queries?.length > 0 && (
//       <div
//         style={{
//           background: "transparent",
//           border: "2px solid #fff",
//           borderRadius: "20px",
//           padding: "1.5rem"
//         }}
//       >
//         <h3 style={{ fontWeight: 600, marginBottom: "1rem", color: "#fff" }}>
//           Suggested Questions
//         </h3>
//         <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
//           {response.suggested_queries.map((q: string, idx: number) => (
//             <button
//               key={idx}
//               onClick={() => setQuery(q)}
//               style={{
//                 padding: "0.375rem 0.75rem",
//                 background: "transparent",
//                 border: "1px solid #fff",
//                 borderRadius: "9999px",
//                 fontSize: "0.875rem",
//                 color: "#e5e7eb",
//                 cursor: "pointer",
//                 transition: "all 0.2s"
//               }}
//             >
//               {q}
//             </button>
//           ))}
//         </div>
//       </div>
//     )}
//   </div>
// )}



//       </div>

//       {/* Footer Input */}
//       <div style={{ width: "100%", background: "#000", borderTop: "1px solid #232838", padding: "1.2rem 1.5rem", position: "sticky", bottom: 0, left: 0, zIndex: 22 }}>
//         <div style={{ maxWidth: "860px", margin: "0 auto" }}>
//           <div style={{ display: "flex", alignItems: "flex-end", gap: ".9rem", width: "100%" }}>
//             <textarea
//               value={query}
//               onChange={(e) => setQuery(e.target.value)}
//               placeholder="Ask a NASA question, or search a paper…"
//               rows={1}
//               style={{
//                 flex: 1,
//                 minHeight: "46px",
//                 maxHeight: "130px",
//                 resize: "none",
//                 borderRadius: "16px",
//                 border: "2px solid white",
//                 background: "transparent",
//                 padding: "0.85rem 1.3rem",
//                 color: "white",
//                 fontFamily: "Mona Sans, sans-serif",
//                 fontSize: "1.05rem",
//                 outline: "none",
//                 lineHeight: "1.5",
//               }}
//               disabled={loading}
//               onKeyDown={(e) => {
//                 if (e.key === "Enter" && !e.shiftKey) {
//                   e.preventDefault();
//                   handleSubmit();
//                 }
//               }}
//             />
//             <button type="button" onClick={handleSubmit} disabled={loading || !query.trim()} style={{ borderRadius: "16px", background: "linear-gradient(90deg,#3b82f6,#a855f7)", width: "80px", height: "46px", display: "flex", justifyContent: "center", alignItems: "center", cursor: loading || !query.trim() ? "not-allowed" : "pointer", opacity: loading || !query.trim() ? 0.6 : 1, border: "none", padding: 0 }}>
//               <Search size={23} color="white" />
//             </button>
//             {mode === "normal" && (
//               <label style={{ cursor: "pointer", display: "flex", alignItems: "center", height: "46px" }}>
//                 <Upload size={26} color="#5f86e6" />
//                 <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: "none" }} />
//               </label>
//             )}
//           </div>
//           {imageFile && (
//             <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "#1f2937", color: "#e5e7eb", fontSize: "0.875rem", padding: "0.5rem 1rem", borderRadius: "9999px", border: "1px solid #374151", marginTop: "0.75rem" }}>
//               📎 {imageFile.name}
//               <button onClick={() => setImageFile(null)} style={{ background: "none", border: "none", color: "#9ca3af", cursor: "pointer", fontWeight: "bold", fontSize: "1.25rem", padding: 0, marginLeft: "0.25rem" }}>×</button>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Node details panel (floating right) */}
//       {selectedNode && (
//         <div style={{
//           position: "fixed",
//           right: 20,
//           top: 100,
//           width: 320,
//           maxHeight: "70vh",
//           overflowY: "auto",
//           background: "#071023",
//           border: "1px solid #23303b",
//           borderRadius: 12,
//           padding: 16,
//           zIndex: 40,
//           boxShadow: "0 10px 40px rgba(0,0,0,0.6)"
//         }}>
//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
//             <h4 style={{ margin: 0, color: "#e5e7eb", fontSize: 16 }}>{selectedNode.title || selectedNode.id}</h4>
//             <button onClick={() => setSelectedNode(null)} style={{ background: "transparent", border: "none", color: "#9ca3af", cursor: "pointer", fontSize: 18 }}>×</button>
//           </div>
//           <div style={{ color: "#9ca3af", marginBottom: 12 }}>{Array.isArray(selectedNode.label) ? selectedNode.label.join(", ") : selectedNode.label}</div>
//           <div style={{ color: "#e5e7eb", fontSize: 13, lineHeight: 1.5 }}>
//             {selectedNode.details && Object.keys(selectedNode.details).length > 0 ? (
//               <table style={{ width: "100%", borderCollapse: "collapse", color: "#e5e7eb", marginBottom: 8 }}>
//                 <tbody>
//                   {Object.entries(selectedNode.details).map(([k, v]) => (
//                     <tr key={k}>
//                       <td style={{ padding: "6px 8px", verticalAlign: "top", color: "#9ca3af", width: "38%", fontSize: 13 }}>{k.replace(/_/g, " ")}</td>
//                       <td style={{ padding: "6px 8px", verticalAlign: "top", color: "#e5e7eb", fontSize: 13 }}>{typeof v === "object" ? JSON.stringify(v) : String(v)}</td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             ) : (
//               <div style={{ color: "#9ca3af" }}>No properties available</div>
//             )}
//           </div>
//         </div>
//       )}

//       <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
//     </div>
//   );
// }

"use client";

import React, { useState, useEffect, useRef } from "react";
import * as d3 from "d3";
import { Search, Upload, ChevronUp, ChevronDown } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface CollapsibleSectionProps {
  title: string;
  expanded: boolean;
  toggle: () => void;
  children: React.ReactNode;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  expanded,
  toggle,
  children,
}) => {
  return (
    <div
      style={{
        background: "transparent",
        border: "2px solid #fff",
        borderRadius: "20px",
        overflow: "hidden",
        marginBottom: "1rem",
      }}
    >
      <button
        onClick={toggle}
        style={{
          width: "100%",
          padding: "1rem 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "transparent",
          border: "none",
          color: "#fff",
          cursor: "pointer",
          fontFamily: "Mona Sans, sans-serif",
        }}
      >
        <h3 style={{ fontWeight: 600, margin: 0 }}>{title}</h3>
        {expanded ? (
          <ChevronUp size={20} color="#8b97a6" />
        ) : (
          <ChevronDown size={20} color="#8b97a6" />
        )}
      </button>
      {expanded && (
        <div style={{ padding: "0 1.5rem 1.5rem", borderTop: "1px solid #333" }}>
          {children}
        </div>
      )}
    </div>
  );
};

interface NodeData {
  id: string;
  labels: string[] | string;
  properties: Record<string, any>;
  relevance_score?: number;
}

interface RelationshipData {
  startNode: string;
  endNode: string;
  type: string;
}

interface GraphResponse {
  nodes: NodeData[];
  relationships: RelationshipData[];
  suggested_questions?: string[];
}
interface LinkObject {
  id: string;
  source: any;
  target: any;
  type: string;
}

export default function Chatbot() {
  const [query, setQuery] = useState("");
  const [lastUserQuery, setLastUserQuery] = useState("");
  const [mode, setMode] = useState<"normal" | "kg">("normal");
  const [response, setResponse] = useState<any>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedSections, setExpandedSections] = useState<{ [key: string]: boolean }>({
    findings: false,
    evidence: false,
    tables: false,
    gaps: false,
    reasoning: false,
    figures: false,
  });

  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const graphRef = useRef<SVGSVGElement | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
  };

  const handleSubmit = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setResponse(null);

    try {
      const endpoint =
        mode === "kg"
          ? "https://spaceapps-backend-cpdv.onrender.com/graph_query"
          : "https://spaceapps-backend-cpdv.onrender.com/chat/";

      const formData = new FormData();
      formData.append(mode === "kg" ? "query" : "message", query);
      formData.append("userId", "1");
      if (mode === "normal" && imageFile) formData.append("image", imageFile);

      const res = await fetch(endpoint, { method: "POST", body: formData });
      const data = await res.json();

      console.log("Response Data:", data);
      setResponse(data);

      setLastUserQuery(query);
      setQuery("");
      setImageFile(null);
      setSelectedNode(null);
    } catch (error) {
      console.error("Error:", error);
      setResponse({ error: "Something went wrong." });
    } finally {
      setLoading(false);
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const globalTextStyle: React.CSSProperties = {
    color: "#e5e7eb",
    fontFamily: "Mona Sans, sans-serif",
    fontSize: "1rem",
    lineHeight: 1.75,
    whiteSpace: "pre-line",
    margin: 0,
  };

  useEffect(() => {
    if (mode !== "kg" || !response?.nodes || !response?.relationships || !graphRef.current) return;

    const nodes = response.nodes.map((n: NodeData) => ({
      id: n.id,
      label: Array.isArray(n.labels) ? n.labels[0] : n.labels,
      title: n.properties?.title || n.properties?.name || n.properties?.symbol || n.id,
      details: n.properties,
      relevance: n.relevance_score,
    }));

    const nodeById: Record<string, any> = {};
    nodes.forEach((n: any) => (nodeById[n.id] = n));

    const linkObjects: LinkObject[] = response.relationships.map((r: any, i: number) => ({
      source: nodeById[r.startNode],
      target: nodeById[r.endNode],
      type: r.type,
      id: `link-${i}`,
    }));

    const svgEl = graphRef.current!;
    const width = svgEl.clientWidth || 900;
    const height = svgEl.clientHeight || 600;

    d3.select(svgEl).selectAll("*").remove();

    const svg = d3.select<SVGSVGElement, unknown>(svgEl).attr("viewBox", `0 0 ${Math.max(width, 900)} ${Math.max(height, 600)}`);
    svg.append("rect").attr("width", "100%").attr("height", "100%").attr("fill", "transparent");

    const svgGroup = svg.append("g");

    const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.1, 3]).on("zoom", (event) => {
      svgGroup.attr("transform", event.transform);
    });
    svg.call(zoom as any);

    const tooltip = d3
      .select("body")
      .append("div")
      .style("position", "absolute")
      .style("padding", "8px")
      .style("background", "#1f2937")
      .style("border", "1px solid #374151")
      .style("border-radius", "6px")
      .style("pointer-events", "none")
      .style("box-shadow", "0 4px 16px rgba(0,0,0,0.3)")
      .style("font-size", "13px")
      .style("color", "#e5e7eb")
      .style("max-width", "360px")
      .style("opacity", "0");

    const defs = svg.append("defs");
    defs
      .append("marker")
      .attr("id", "arrow")
      .attr("viewBox", "0 -6 12 12")
      .attr("refX", 22)
      .attr("refY", 0)
      .attr("markerWidth", 10)
      .attr("markerHeight", 10)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-6L12,0L0,6")
      .attr("fill", "#9ca3af");

    const linkGroup = svgGroup.append("g").attr("class", "links");
    const nodeGroup = svgGroup.append("g").attr("class", "nodes");
    const labelGroup = svgGroup.append("g").attr("class", "link-labels");

    const link = linkGroup
      .selectAll("path")
      .data(linkObjects)
      .enter()
      .append("path")
      .attr("fill", "none")
      .attr("stroke", "#9ca3af")
      .attr("stroke-width", 2)
      .attr("stroke-opacity", 0.85)
      .attr("marker-end", "url(#arrow)")
      .attr("class", (d: any) => `link-${d.id}`)
      .style("mix-blend-mode", "normal");

    const linkLabel = labelGroup
      .selectAll("text")
      .data(linkObjects)
      .enter()
      .append("text")
      .attr("font-size", 11)
      .attr("fill", "#cbd5e1")
      .attr("pointer-events", "none")
      .attr("text-anchor", "middle")
      .text((d: any) => (d.type ? d.type : ""));

    const node = nodeGroup
      .selectAll("g")
      .data(nodes)
      .enter()
      .append("g")
      .attr("class", (d: any) => `node-${d.id}`)
      .style("cursor", "pointer");

    node
      .append("circle")
      .attr("r", (d: any) => (typeof d.relevance === "number" ? Math.min(Math.max(d.relevance, 1), 8) + 8 : 12))
      .attr("fill", (d: any) => (d.label === "Paper" ? "#3b82f6" : "#10b981"))
      .attr("stroke", "#ffffff")
      .attr("stroke-width", 2);

    node
      .append("text")
      .text((d: any) => (d.title && d.title.length > 30 ? d.title.slice(0, 29) + "…" : d.title))
      .attr("dx", 14)
      .attr("dy", "0.35em")
      .attr("font-size", 11)
      .attr("fill", "#e5e7eb")
      .style("pointer-events", "none");

    const simulation = d3
      .forceSimulation(nodes as any)
      .force("link", d3.forceLink(linkObjects as any).id((d: any) => d.id).distance(120).strength(1))
      .force("charge", d3.forceManyBody().strength(-280))
      .force("center", d3.forceCenter(Math.max(width, 900) / 2, Math.max(height, 600) / 2))
      .force("collision", d3.forceCollide().radius(30))
      .alpha(0.9)
      .on("tick", ticked);

    node.call(
      d3
        .drag<any, any>()
        .on("start", (event: any, d: any) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on("drag", (event: any, d: any) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on("end", (event: any, d: any) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
    );

    node
      .on("mouseover", (event: any, d: any) => {
        tooltip.transition().duration(120).style("opacity", 1);
        const escapeHtml = (unsafe: string) =>
          String(unsafe)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
        tooltip
          .html(
            `<div style="max-width:360px"><strong>${escapeHtml(d.title)}</strong><br/><small>${escapeHtml(
              String(d.label || "")
            )}</small><div style="margin-top:6px">${Object.entries(d.details || {})
              .slice(0, 4)
              .map(([k, v]) => `<div><strong>${escapeHtml(k)}:</strong> ${escapeHtml(String(v))}</div>`)
              .join("")}</div></div>`
          )
          .style("left", event.pageX + 12 + "px")
          .style("top", event.pageY - 28 + "px");

        setHoveredNodeId(d.id);
        highlightNeighborhood(d.id);
      })
      .on("mousemove", (event: any) => {
        tooltip.style("left", event.pageX + 12 + "px").style("top", event.pageY - 28 + "px");
      })
      .on("mouseout", () => {
        tooltip.transition().duration(120).style("opacity", 0);
        setHoveredNodeId(null);
        resetHighlight();
      })
      .on("click", (event: any, d: any) => {
        setSelectedNode(d);
        const transform = d3.zoomTransform(svg.node() as any);
        const scale = transform.k;
        svg
          .transition()
          .duration(600)
          .call(zoom.transform as any, d3.zoomIdentity.translate(width / 2 - d.x * 1.2, height / 2 - d.y * 1.2).scale(1.2));
        highlightNeighborhood(d.id, true);
      });

    function highlightNeighborhood(nodeId: string, persistent = false) {
      const connectedNodes = new Set<string>();
      const connectedLinks = new Set<string>();
      linkObjects.forEach((lk: any) => {
        if (lk.source.id === nodeId || lk.target.id === nodeId) {
          connectedLinks.add(lk.id);
          connectedNodes.add(lk.source.id);
          connectedNodes.add(lk.target.id);
        }
      });
      link.each(function (d: any) {
        const path = d3.select(this);
        if (connectedLinks.has(d.id)) {
          path.attr("stroke", "#60a5fa").attr("stroke-width", 3).attr("stroke-opacity", 1);
        } else {
          path.attr("stroke", "#6b7280").attr("stroke-width", 1).attr("stroke-opacity", 0.2);
        }
      });
      node.each(function (d: any) {
        const g = d3.select(this);
        const circle = g.select("circle");
        if (connectedNodes.has(d.id)) {
          circle.attr("stroke", "#fff").attr("stroke-width", d.id === nodeId ? 3 : 2);
          circle.attr("fill", d.id === nodeId ? "#f97316" : circle.attr("fill"));
        } else {
          circle.attr("stroke", "#999").attr("stroke-width", 1);
        }
      });
      linkLabel.attr("fill", (d: any) => (connectedLinks.has(d.id) ? "#c7d2fe" : "#374151"));
    }

    function resetHighlight() {
      link.attr("stroke", "#9ca3af").attr("stroke-width", 2).attr("stroke-opacity", 0.85);
      node.select("circle").attr("stroke", "#fff").attr("stroke-width", 2);
      linkLabel.attr("fill", "#cbd5e1");
    }

    function ticked() {
      link.attr("d", (d: any) => {
        if (!d.source || !d.target) return "";
        const sx = d.source.x;
        const sy = d.source.y;
        const tx = d.target.x;
        const ty = d.target.y;
        const dx = tx - sx;
        const dy = ty - sy;
        const cx = sx + dx / 2 - dy * 0.12;
        const cy = sy + dy / 2 + dx * 0.12;
        return `M${sx},${sy} Q${cx},${cy} ${tx},${ty}`;
      });

      linkLabel.attr("transform", (d: any) => {
        if (!d.source || !d.target) return "";
        const sx = d.source.x;
        const sy = d.source.y;
        const tx = d.target.x;
        const ty = d.target.y;
        const dx = tx - sx;
        const dy = ty - sy;
        const cx = sx + dx / 2 - dy * 0.12;
        const cy = sy + dy / 1.9 + dx * 0.12;
        return `translate(${cx},${cy})`;
      });

      node.attr("transform", (d: any) => `translate(${d.x},${d.y})`);
    }

    return () => {
      simulation.stop();
      tooltip.remove();
      d3.select(svgEl).selectAll("*").remove();
    };
  }, [response, mode]);

  return (
    <div
      style={{
        background: "#000",
        fontFamily: "'Mona Sans', sans-serif",
        color: "#fff",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ background: "#000", padding: "2rem 1.5rem 1rem" }}>
        <div style={{ textAlign: "left", maxWidth: "860px", margin: "0 auto 1.5rem auto" }}>
          <h1
            style={{
              fontFamily: "Metrophobic, sans-serif",
              fontWeight: 400,
              fontSize: "2.5rem",
              background: "linear-gradient(90deg,#3b82f6,#a855f7)",
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              color: "transparent",
              WebkitTextFillColor: "transparent",
              margin: 0,
              letterSpacing: ".07em",
            }}
          >
            Tachyo Buddy
          </h1>
          <div style={{ fontFamily: "Mona Sans, sans-serif", fontWeight: 400, color: "#a1a1aa", marginTop: "0.5rem" }}>
            Ask science questions or search the space knowledge base
          </div>
        </div>
        <div style={{ display: "flex", gap: ".7rem", flexDirection: "row-reverse", maxWidth: "860px", margin: "0 auto" }}>
          <button
            style={{
              padding: "0.4rem 1.1rem",
              color: mode === "kg" ? "#fff" : "#8b97a6",
              fontWeight: 600,
              background: mode === "kg" ? "linear-gradient(90deg,#3b82f6,#a855f7)" : "transparent",
              border: "2px solid #fff",
              borderRadius: 16,
              fontFamily: "Mona Sans, sans-serif",
              fontSize: ".97rem",
              transition: "all .18s",
              cursor: "pointer",
            }}
            onClick={() => setMode("kg")}
          >
            Knowledge Graph
          </button>
          <button
            style={{
              padding: "0.4rem 1.1rem",
              color: mode === "normal" ? "#fff" : "#8b97a6",
              fontWeight: 600,
              background: mode === "normal" ? "linear-gradient(90deg,#3b82f6,#a855f7)" : "transparent",
              border: "2px solid #fff",
              borderRadius: 16,
              fontFamily: "Mona Sans, sans-serif",
              fontSize: ".97rem",
              transition: "all .18s",
              cursor: "pointer",
            }}
            onClick={() => setMode("normal")}
          >
            Normal Mode
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          padding: "1rem 1.5rem",
          maxWidth: "860px",
          width: "100%",
          margin: "0 auto",
          paddingBottom: "10rem",
        }}
      >
        {loading && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", color: "#a1a1aa", padding: "2rem" }}>
            <div style={{ width: "1.25rem", height: "1.25rem", border: "2px solid #374151", borderTopColor: "#3b82f6", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
            <span>Thinking...</span>
          </div>
        )}

        {mode === "normal" && response?.reply && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* User query displayed on top */}
            {lastUserQuery && (
              <div
                style={{
                  alignSelf: "flex-end",
                  background: "#3b82f6",
                  color: "#fff",
                  borderRadius: "16px",
                  padding: "0.75rem 1rem",
                  maxWidth: "80%",
                  fontFamily: "Mona Sans, sans-serif",
                  fontSize: "1rem",
                  whiteSpace: "pre-wrap",
                  wordWrap: "break-word",
                }}
              >
                {lastUserQuery}
              </div>
            )}

            {response.reply.answer && (
              <div style={{ background: "transparent", border: "2px solid #fff", borderRadius: "20px", padding: "1.5rem", color: "#fff" }}>
                <div style={{ ...globalTextStyle, marginBottom: "0.75rem" }}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {response.reply.answer}
                  </ReactMarkdown>
                </div>
              </div>
            )}

            {response.reply.reasoning && (
              <CollapsibleSection title="Reasoning" expanded={expandedSections.reasoning} toggle={() => toggleSection("reasoning")}>
                <p style={{ color: "#e5e7eb", lineHeight: "1.8", whiteSpace: "pre-line", margin: 0 }}>{response.reply.reasoning}</p>
              </CollapsibleSection>
            )}

            {response.reply.key_findings?.length > 0 && (
              <CollapsibleSection title="Key Findings" expanded={expandedSections.findings} toggle={() => toggleSection("findings")}>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {response.reply.key_findings.map((kf: string, idx: number) => (
                    <li key={idx} style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem", alignItems: "flex-start" }}>
                      <span style={{ width: "0.6rem", height: "0.6rem", background: "#3b82f6", borderRadius: "50%", marginTop: "0.4rem", flexShrink: 0 }} />
                      <p style={{ color: "#e5e7eb", margin: 0, lineHeight: "1.6" }}>{kf}</p>
                    </li>
                  ))}
                </ul>
              </CollapsibleSection>
            )}

            {response.reply.knowledge_gaps?.length > 0 && (
              <CollapsibleSection title="Knowledge Gaps" expanded={expandedSections.gaps} toggle={() => toggleSection("gaps")}>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {response.reply.knowledge_gaps.map((kf: string, idx: number) => (
                    <li key={idx} style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem", alignItems: "flex-start" }}>
                      <span style={{ width: "0.6rem", height: "0.6rem", background: "#3b82f6", borderRadius: "50%", marginTop: "0.4rem", flexShrink: 0 }} />
                      <p style={{ color: "#e5e7eb", margin: 0, lineHeight: "1.6" }}>{kf}</p>
                    </li>
                  ))}
                </ul>
              </CollapsibleSection>
            )}

            {response.reply.evidence_summary && (
              <CollapsibleSection title="Evidence Summary" expanded={expandedSections.evidence} toggle={() => toggleSection("evidence")}>
                <div style={{ maxHeight: "350px", overflowY: "auto", overflowX: "auto", backgroundColor: "#0f1724", borderRadius: "8px", padding: "1rem", marginTop: "0.5rem" }}>
                  {Array.isArray(response.reply.evidence_summary) && response.reply.evidence_summary.length > 0 && typeof response.reply.evidence_summary[0] === "object" ? (
                    <table style={{ width: "100%", borderCollapse: "collapse", color: "#e5e7eb", fontFamily: "Mona Sans, sans-serif", fontSize: "0.95rem" }}>
                      <thead>
                        <tr>
                          {Object.keys(response.reply.evidence_summary[0]).map((key) => (
                            <th
                              key={key}
                              style={{
                                borderBottom: "1px solid #24303a",
                                textAlign: "left",
                                padding: "0.75rem",
                                color: "#93c5fd",
                                fontWeight: 600,
                                textTransform: "capitalize",
                              }}
                            >
                              {key.replace(/_/g, " ")}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {response.reply.evidence_summary.map((row: any, i: number) => (
                          <tr key={i}>
                            {Object.values(row).map((val: any, j: number) => (
                              <td key={j} style={{ borderBottom: "1px solid #111827", padding: "0.75rem", verticalAlign: "top", color: "#f1f5f9", lineHeight: "1.6" }}>
                                {typeof val === "object" ? JSON.stringify(val, null, 2) : String(val)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p style={{ color: "#e5e7eb", lineHeight: "1.7", whiteSpace: "pre-line", fontSize: "0.95rem", margin: "0.5rem 0" }}>
                      {String(response.reply.evidence_summary)}
                    </p>
                  )}
                </div>
              </CollapsibleSection>
            )}

            {/* Relevant Tables */}
            {(() => {
              const tables = response.relevant_tables || response.reply?.relevant_tables || [];
              if (!Array.isArray(tables) || tables.length === 0) return null;

              return (
                <CollapsibleSection title={`Relevant Tables (${tables.length})`} expanded={expandedSections.tables} toggle={() => toggleSection("tables")}>
                  <div
                    style={{
                      maxHeight: "350px",
                      overflowY: "auto",
                      overflowX: "auto",
                      backgroundColor: "#0f1724",
                      borderRadius: "8px",
                      padding: "1rem",
                      marginTop: "0.5rem",
                    }}
                  >
                    {tables.map((tableData: any, idx: number) => {
                      const rows: Record<string, any>[] = Array.isArray(tableData.table_json)
                        ? tableData.table_json
                        : tableData.table_json
                        ? [tableData.table_json]
                        : [];
                      if (rows.length === 0) return null;
                      const headers: string[] = Object.keys(rows[0] || {});

                      return (
                        <div key={idx} style={{ marginBottom: "2rem" }}>
                          <h4 style={{ fontWeight: 600, color: "#93c5fd", marginBottom: "0.75rem" }}>
                            {tableData.table_name || `Table ${idx + 1}`}
                          </h4>
                          <table
                            style={{
                              width: "100%",
                              borderCollapse: "collapse",
                              color: "#e5e7eb",
                              fontFamily: "Mona Sans, sans-serif",
                              fontSize: "0.95rem",
                            }}
                          >
                            <thead>
                              <tr>
                                {headers.map((header: string) => (
                                  <th
                                    key={header}
                                    style={{
                                      borderBottom: "1px solid #24303a",
                                      textAlign: "left",
                                      padding: "0.75rem",
                                      color: "#93c5fd",
                                      fontWeight: 600,
                                      textTransform: "capitalize",
                                    }}
                                  >
                                    {header.replace(/_/g, " ")}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((row: Record<string, any>, rowIdx: number) => (
                                <tr key={rowIdx}>
                                  {headers.map((header: string) => (
                                    <td
                                      key={header}
                                      style={{
                                        borderBottom: "1px solid #111827",
                                        padding: "0.75rem",
                                        verticalAlign: "top",
                                        color: "#f1f5f9",
                                        lineHeight: "1.6",
                                      }}
                                    >
                                      {String(row[header] ?? "")}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })}
                  </div>
                </CollapsibleSection>
              );
            })()}

            {/* Relevant Figures */}
            {(() => {
              const figures = response.relevant_figures || response.reply?.relevant_figures || [];
              if (!Array.isArray(figures) || figures.length === 0) return null;

              return (
                <CollapsibleSection title={`Relevant Figures (${figures.length})`} expanded={expandedSections.figures} toggle={() => toggleSection("figures")}>
                  <div
                    style={{
                      maxHeight: "350px",
                      overflowY: "auto",
                      overflowX: "auto",
                      backgroundColor: "#0f1724",
                      borderRadius: "8px",
                      padding: "1rem",
                      marginTop: "0.5rem",
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                      gap: "1rem",
                    }}
                  >
                    {figures.map((fig, idx) => {
                      if (!fig) return null;
                      let mimeType = "image/png";
                      if (fig.base64_image?.startsWith("/9j/")) mimeType = "image/jpeg";
                      const imageSrc = fig.base64_image?.startsWith("data:") ? fig.base64_image : `data:${mimeType};base64,${fig.base64_image}`;

                      return (
                        <div
                          key={idx}
                          style={{
                            border: "1px solid #172033",
                            borderRadius: 12,
                            overflow: "hidden",
                            background: "#071024",
                            padding: 8,
                          }}
                        >
                          <div style={{ marginBottom: 8, color: "#9ca3af", fontSize: 12 }}>
                            {fig.source && <div><strong>Source:</strong> {fig.source}</div>}
                            {fig.item_id && <div><strong>ID:</strong> {fig.item_id}</div>}
                            {fig.relevance_score !== undefined && <div><strong>Relevance Score:</strong> {fig.relevance_score}</div>}
                            {fig.details && <div><strong>Details:</strong> {fig.details}</div>}
                          </div>
                          {fig.base64_image && (
                            <img
                              src={imageSrc}
                              alt={`Figure ${idx + 1} - ${fig.item_id}`}
                              style={{ width: "100%", height: "auto", display: "block", borderRadius: 8 }}
                            />
                          )}
                          <div style={{ marginTop: 8, color: "#9ca3af", fontSize: 12 }}>{`Figure ${idx + 1}`}</div>
                        </div>
                      );
                    })}
                  </div>
                </CollapsibleSection>
              );
            })()}
          </div>
        )}

        {mode === "kg" && response && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div
              style={{
                background: "transparent",
                border: "2px solid #fff",
                borderRadius: "20px",
                padding: "1rem",
                position: "relative",
                marginBottom: "1rem",
              }}
            >
              <svg ref={graphRef} style={{ width: "100%", height: "600px", borderRadius: 12 }} />
              {response.summary && (
                <div
                  style={{
                    marginTop: "1.5rem",
                    color: "#e5e7eb",
                    background: "#0f1724",
                    borderRadius: "10px",
                    padding: "1rem",
                    fontSize: "1.07rem",
                    fontFamily: "Mona Sans, sans-serif",
                  }}
                >
                  <div style={{ fontWeight: 600, color: "#93c5fd", marginBottom: "0.5rem" }}>Summary</div>
                  <div>
                    <strong>Node Count:</strong> {response.summary.node_count ?? 0}
                    <br />
                    <strong>Relationship Count:</strong> {response.summary.relationship_count ?? 0}
                    <br />
                    <strong>Node Types:</strong>{" "}
                    {Array.isArray(response.summary.node_types) && response.summary.node_types.length > 0
                      ? response.summary.node_types.join(", ")
                      : "None"}
                  </div>
                </div>
              )}
            </div>

            {response.suggested_queries?.length > 0 && (
              <div
                style={{
                  background: "transparent",
                  border: "2px solid #fff",
                  borderRadius: "20px",
                  padding: "1.5rem",
                }}
              >
                <h3 style={{ fontWeight: 600, marginBottom: "1rem", color: "#fff" }}>Suggested Questions</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {response.suggested_queries.map((q: string, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => setQuery(q)}
                      style={{
                        padding: "0.375rem 0.75rem",
                        background: "transparent",
                        border: "1px solid #fff",
                        borderRadius: "9999px",
                        fontSize: "0.875rem",
                        color: "#e5e7eb",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ width: "100%", background: "#000", borderTop: "1px solid #232838", padding: "1.2rem 1.5rem", position: "sticky", bottom: 0, left: 0, zIndex: 22 }}>
        <div style={{ maxWidth: "860px", margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: ".9rem", width: "100%" }}>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a NASA question, or search a paper…"
              rows={1}
              style={{
                flex: 1,
                minHeight: "46px",
                maxHeight: "130px",
                resize: "none",
                borderRadius: "16px",
                border: "2px solid white",
                background: "transparent",
                padding: "0.85rem 1.3rem",
                color: "white",
                fontFamily: "Mona Sans, sans-serif",
                fontSize: "1.05rem",
                outline: "none",
                lineHeight: "1.5",
              }}
              disabled={loading}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
            <button type="button" onClick={handleSubmit} disabled={loading || !query.trim()} style={{ borderRadius: "16px", background: "linear-gradient(90deg,#3b82f6,#a855f7)", width: "80px", height: "46px", display: "flex", justifyContent: "center", alignItems: "center", cursor: loading || !query.trim() ? "not-allowed" : "pointer", opacity: loading || !query.trim() ? 0.6 : 1, border: "none", padding: 0 }}>
              <Search size={23} color="white" />
            </button>
            {mode === "normal" && (
              <label style={{ cursor: "pointer", display: "flex", alignItems: "center", height: "46px" }}>
                <Upload size={26} color="#5f86e6" />
                <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: "none" }} />
              </label>
            )}
          </div>
          {imageFile && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "#1f2937", color: "#e5e7eb", fontSize: "0.875rem", padding: "0.5rem 1rem", borderRadius: "9999px", border: "1px solid #374151", marginTop: "0.75rem" }}>
              📎 {imageFile.name}
              <button onClick={() => setImageFile(null)} style={{ background: "none", border: "none", color: "#9ca3af", cursor: "pointer", fontWeight: "bold", fontSize: "1.25rem", padding: 0, marginLeft: "0.25rem" }}>×</button>
            </div>
          )}
        </div>
      </div>

      {selectedNode && (
        <div
          style={{
            position: "fixed",
            right: 20,
            top: 100,
            width: 320,
            maxHeight: "70vh",
            overflowY: "auto",
            background: "#071023",
            border: "1px solid #23303b",
            borderRadius: 12,
            padding: 16,
            zIndex: 40,
            boxShadow: "0 10px 40px rgba(0,0,0,0.6)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <h4 style={{ margin: 0, color: "#e5e7eb", fontSize: 16 }}>{selectedNode.title || selectedNode.id}</h4>
            <button onClick={() => setSelectedNode(null)} style={{ background: "transparent", border: "none", color: "#9ca3af", cursor: "pointer", fontSize: 18 }}>×</button>
          </div>
          <div style={{ color: "#9ca3af", marginBottom: 12 }}>{Array.isArray(selectedNode.label) ? selectedNode.label.join(", ") : selectedNode.label}</div>
          <div style={{ color: "#e5e7eb", fontSize: 13, lineHeight: 1.5 }}>
            {selectedNode.details && Object.keys(selectedNode.details).length > 0 ? (
              <table style={{ width: "100%", borderCollapse: "collapse", color: "#e5e7eb", marginBottom: 8 }}>
                <tbody>
                  {Object.entries(selectedNode.details).map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ padding: "6px 8px", verticalAlign: "top", color: "#9ca3af", width: "38%", fontSize: 13 }}>{k.replace(/_/g, " ")}</td>
                      <td style={{ padding: "6px 8px", verticalAlign: "top", color: "#e5e7eb", fontSize: 13 }}>{typeof v === "object" ? JSON.stringify(v) : String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ color: "#9ca3af" }}>No properties available</div>
            )}
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
