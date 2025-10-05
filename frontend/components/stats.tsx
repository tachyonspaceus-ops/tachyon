"use client";
import React, { useState, useEffect, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  FileText,
  TrendingUp,
  Database,
  Activity,
} from "lucide-react";

// ---------- Types ----------
interface Evidence {
  claim: string;
  source: string;
  confidence: number;
  evidence_type: string;
}

interface ResearchData {
  key_findings: string[];
  evidence_summary: Evidence[];
}

// ---------- Component ----------
const Stats: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"overview" | "evidence" | "statistics">("overview");
  const [filterSource, setFilterSource] = useState<string>("all");
  const [filterConfidence, setFilterConfidence] = useState<string>("all");
  const [researchData, setResearchData] = useState<ResearchData | null>(null);
  const [loading, setLoading] = useState(true);

  // Load JSON file from public folder
  useEffect(() => {
    fetch("/rag_results.json")
      .then((res) => res.json())
      .then((data: ResearchData) => {
        setResearchData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error loading JSON:", err);
        setLoading(false);
      });
  }, []);

  // Filtering evidence
  const filteredEvidence = useMemo(() => {
    if (!researchData) return [];
    return researchData.evidence_summary.filter((item: Evidence) => {
      const sourceMatch =
        filterSource === "all" || item.source === filterSource;
      const confidenceMatch =
        filterConfidence === "all" ||
        item.confidence >= parseFloat(filterConfidence);
      return sourceMatch && confidenceMatch;
    });
  }, [researchData, filterSource, filterConfidence]);

  // Categorize claims
  const claimCategories = useMemo(() => {
    if (!researchData) return {};
    const categories: Record<string, number> = {
      skeletal: 0,
      cardiovascular: 0,
      oxidative: 0,
      other: 0,
    };
    researchData.evidence_summary.forEach((item: Evidence) => {
      const claim = item.claim.toLowerCase();
      if (
        claim.includes("bone") ||
        claim.includes("osteoporosis") ||
        claim.includes("skeletal")
      ) {
        categories.skeletal++;
      } else if (claim.includes("cardio")) {
        categories.cardiovascular++;
      } else if (claim.includes("oxidative")) {
        categories.oxidative++;
      } else {
        categories.other++;
      }
    });
    return categories;
  }, [researchData]);

  const COLORS = ["#4F46E5", "#0EA5E9", "#FACC15", "#F43F5E"];

  // ---------- Loading / Error ----------
  if (loading) {
    return (
      <div className="p-6 text-center text-white">
        🚀 Loading research data...
      </div>
    );
  }

  if (!researchData) {
    return (
      <div className="p-6 text-center text-red-400">
        ❌ Failed to load research data.
      </div>
    );
  }

  // ---------- UI ----------
  return (
    <div className="p-8 h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 text-white">
      <h1 className="text-4xl font-bold mb-8 flex items-center gap-3 text-indigo-400">
        <Database className="text-indigo-500" /> NASA Research Stats
      </h1>

      {/* Tabs */}
      <div className="flex gap-6 mb-8">
        {["overview", "evidence", "statistics"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as "overview" | "evidence" | "statistics")}
            className={`px-6 py-2 rounded-full font-medium capitalize transition-all duration-300 ${activeTab === tab
              ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/50"
              : "bg-gray-800 hover:bg-gray-700"
              }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {researchData.key_findings.map((finding, idx) => (
            <div
              key={idx}
              className="bg-gray-800/60 backdrop-blur-md p-5 rounded-xl shadow-lg border border-gray-700 flex gap-3 hover:shadow-indigo-500/40 transition"
            >
              <FileText className="text-indigo-400 mt-1" />
              <p>{finding}</p>
            </div>
          ))}
        </div>
      )}

      {/* Evidence */}
      {activeTab === "evidence" && (
        <div>
          <div className="flex gap-4 mb-6">
            <select
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value)}
              className="px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white"
            >
              <option value="all">All Sources</option>
              {[...new Set(researchData.evidence_summary.map((e) => e.source))].map(
                (src) => {
                  const sourceStr = String(src);
                  return (
                    <option key={sourceStr} value={sourceStr}>
                      {sourceStr}
                    </option>
                  );
                }
              )}
            </select>

            <select
              value={filterConfidence}
              onChange={(e) => setFilterConfidence(e.target.value)}
              className="px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white"
            >
              <option value="all">All Confidence</option>
              <option value="0.8">≥ 0.8</option>
              <option value="0.9">≥ 0.9</option>
            </select>
          </div>

          <div className="space-y-4">
            {filteredEvidence.map((e, idx) => (
              <div
                key={idx}
                className="bg-gray-800/70 p-5 rounded-lg shadow-md border border-gray-700 flex justify-between hover:shadow-cyan-500/30 transition"
              >
                <div>
                  <p className="font-semibold text-indigo-300">{e.claim}</p>
                  <p className="text-sm text-gray-400">Source: {e.source}</p>
                </div>
                <div className="text-right">
                  <span className="text-cyan-400 font-medium">
                    Conf: {e.confidence}
                  </span>
                  <p className="text-sm text-gray-400">{e.evidence_type}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Statistics */}
      {activeTab === "statistics" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Pie Chart */}
          <div className="bg-gray-800/70 p-6 rounded-lg shadow-md border border-gray-700">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-indigo-300">
              <TrendingUp /> Claim Categories
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={Object.keys(claimCategories).map((key) => ({
                    name: key,
                    value: claimCategories[key],
                  }))}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={110}
                  label
                >
                  {Object.keys(claimCategories).map((key, idx) => (
                    <Cell key={key} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Bar Chart */}
          <div className="bg-gray-800/70 p-6 rounded-lg shadow-md border border-gray-700">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-purple-300">
              <Activity /> Evidence Confidence
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={researchData.evidence_summary}>
                <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                <XAxis dataKey="source" stroke="#aaa" />
                <YAxis stroke="#aaa" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f2937",
                    borderRadius: "8px",
                    border: "1px solid #333",
                  }}
                />
                <Bar dataKey="confidence" fill="#6366F1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stats;
