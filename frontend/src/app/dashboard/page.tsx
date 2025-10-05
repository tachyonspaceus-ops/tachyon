"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "components/ui/tabs";
import { Input } from "components/ui/input";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Cell,
  PieChart,
  Pie,
  ComposedChart,
  CartesianGrid
} from "recharts";
import { TrendingUp, Users, FileText, Award, Globe, Sparkles, Brain, Rocket, Search } from "lucide-react";
// Font imports for Mona Sans and Metrophobic (adds tags just once):
if (typeof window !== 'undefined') {
  if (!document.getElementById('import-mona-sans')) {
    const mona = document.createElement('link');
    mona.rel = 'stylesheet';
    mona.href = 'https://fonts.googleapis.com/css2?family=Mona+Sans:wght@400;500;700&display=swap';
    mona.id = 'import-mona-sans';
    document.head.appendChild(mona);
  }
  if (!document.getElementById('import-metrophobic')) {
    const metrophobic = document.createElement('link');
    metrophobic.rel = 'stylesheet';
    metrophobic.href = 'https://fonts.googleapis.com/css2?family=Metrophobic&display=swap';
    metrophobic.id = 'import-metrophobic';
    document.head.appendChild(metrophobic);
  }
}

interface Paper {
  id: string;
  title: string;
  authors: string[];
  year: number | null;  // ← Change: can be null in your JSON
  type: string;
  institution: string;
  country: string;
  abstract: string;
  keywords_original: string[];
  keywords_extracted: string[];
  topic_id: number;
  topic_label: string;
  cluster_embedding?: number[];
  similar_papers?: string[];
  citations_count: number;
  downloads_count: number;
  journal_impact_factor: number;
  journal_name: string;      // ← Add this
  doi: string;               // ← Add this
  pmid: string;              // ← Add this
  pmc_id: string;            // ← Add this
  pmc_url: string;           // ← Add this (instead of "link")
  derived_metrics: {
    is_emerging_topic: boolean;
    novelty_score: number;
    influential_score: number;
  };
}


export default function Dashboard() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [search, setSearch] = useState("");
  const [filteredPapers, setFilteredPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Try to load papers from file, fallback to sample data
    const loadPapers = async () => {
      try {
        const response = await fetch('/data/dashboard.json');
        const data = await response.json();
        setPapers(data);
        setFilteredPapers(data);
      } catch (error) {
        console.log('Using sample data');
        setPapers([]);
        setFilteredPapers([]);
      } finally {
        setLoading(false);
      }
    };
    loadPapers();
  }, []);

  const analytics = useMemo(() => {
    const totalPapers = papers.length;
    const avgCitations = papers.reduce((sum, p) => sum + p.citations_count, 0) / totalPapers;
    const emergingTopics = papers.filter(p => p.derived_metrics.is_emerging_topic).length;

    const byYear = Object.entries(
      papers.reduce((acc, p) => {
        const year = p.year || 2020; // ← Add fallback
        acc[year] = (acc[year] || 0) + 1;
        return acc;
      }, {} as Record<number, number>)
    ).map(([year, count]) => ({
      year: parseInt(year),
      count,
      citations: papers.filter(p => p.year === parseInt(year))
        .reduce((sum, p) => sum + p.citations_count, 0)
    })).sort((a, b) => a.year - b.year);

    const topicData = Object.entries(
      papers.reduce((acc, p) => {
        if (!acc[p.topic_label]) {
          acc[p.topic_label] = { count: 0, citations: 0, novelty: 0, influence: 0 };
        }
        acc[p.topic_label].count += 1;
        acc[p.topic_label].citations += p.citations_count;
        acc[p.topic_label].novelty += p.derived_metrics.novelty_score;
        acc[p.topic_label].influence += p.derived_metrics.influential_score;
        return acc;
      }, {} as Record<string, any>)
    ).map(([topic, data]) => ({
      topic,
      count: data.count,
      avgCitations: Math.round(data.citations / data.count),
      avgNovelty: parseFloat((data.novelty / data.count).toFixed(2)),
      avgInfluence: parseFloat((data.influence / data.count).toFixed(2))
    }));

    const authorStats = Object.entries(
      papers.reduce((acc, p) => {
        p.authors.forEach(author => {
          if (!acc[author]) {
            acc[author] = { papers: 0, citations: 0, hIndex: 0 };
          }
          acc[author].papers += 1;
          acc[author].citations += p.citations_count;
        });
        return acc;
      }, {} as Record<string, any>)
    ).map(([author, stats]) => ({
      author,
      papers: stats.papers,
      citations: stats.citations,
      avgCitations: Math.round(stats.citations / stats.papers),
      hIndex: Math.min(stats.papers, Math.floor(Math.sqrt(stats.citations)))
    })).sort((a, b) => b.citations - a.citations).slice(0, 10);

    const institutionData = Object.entries(
      papers.reduce((acc, p) => {
        const inst = p.institution || "Unknown"; // ← Add fallback
        if (!acc[p.institution]) {
          acc[p.institution] = { count: 0, citations: 0, impact: 0 };
        }
        acc[p.institution].count += 1;
        acc[p.institution].citations += p.citations_count;
        acc[p.institution].impact += p.journal_impact_factor;
        return acc;
      }, {} as Record<string, any>)
    ).map(([institution, data]) => ({
      institution,
      papers: data.count,
      totalCitations: data.citations,
      avgImpact: parseFloat((data.impact / data.count).toFixed(2))
    })).sort((a, b) => b.totalCitations - a.totalCitations).slice(0, 8);

    const countryData = Object.entries(
      papers.reduce((acc, p) => {
        const country = p.country || "Unknown"; // ← Add fallback
        acc[p.country] = (acc[p.country] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    ).map(([country, count]) => ({ country, value: count }));

    const impactQuadrants = papers.map(p => ({
      id: p.id,
      title: p.title,
      novelty: p.derived_metrics.novelty_score,
      influence: p.derived_metrics.influential_score,
      citations: p.citations_count,
      year: p.year
    }));

    const emergingTimeline = byYear.map(y => ({
      year: y.year,
      emerging: papers.filter(p => p.year === y.year && p.derived_metrics.is_emerging_topic).length,
      total: y.count
    }));

    return {
      totalPapers,
      avgCitations: Math.round(avgCitations),
      emergingTopics,
      uniqueAuthors: new Set(papers.flatMap(p => p.authors)).size,
      byYear,
      topicData,
      authorStats,
      institutionData,
      countryData,
      impactQuadrants,
      emergingTimeline
    };
  }, [papers]);

  useEffect(() => {
    if (!search) {
      setFilteredPapers(papers);
    } else {
      setFilteredPapers(
        papers.filter(p =>
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          p.abstract.toLowerCase().includes(search.toLowerCase()) ||
          p.authors.some(a => a.toLowerCase().includes(search.toLowerCase())) ||
          p.topic_label.toLowerCase().includes(search.toLowerCase())
        )
      );
    }
  }, [search, papers]);

  const COLORS = ["#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#6366f1"];

  // SECOND: Add empty state check HERE (after loading, before main return)
  if (papers.length === 0) {
    return (
      <div className="h-screen overflow-y-auto bg-black text-white">
        <div className="text-center">
          <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <div className="text-white text-2xl mb-2">No data available</div>
          <div className="text-gray-400">Please check that /data/dashboard.json exists</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-y-auto bg-black text-white">
      <style>{`
  * {
    scrollbar-width: thin;
    scrollbar-color: #8b5cf6 #1e293b;
  }

  *::-webkit-scrollbar {
    width: 12px;
  }

  *::-webkit-scrollbar-track {
    background: #1e293b;
    border-radius: 4px;
  }

  *::-webkit-scrollbar-thumb {
    background: #8b5cf6;
    border-radius: 4px;
  }

  *::-webkit-scrollbar-thumb:hover {
    background: #a78bfa;
  }
`}</style>

      {/* Header */}
      <div className="bg-black text-white p-4 md:p-8 overflow-y-auto" style={{ fontFamily: 'Mona Sans, sans-serif' }}>
        <header className="mb-6 " style={{ textAlign: "left", maxWidth: '100%', margin: "0 auto .5rem auto" }}>
          <h1
            style={{
              fontFamily: 'Metrophobic, sans-serif',
              fontWeight: 400,
              fontSize: '2.5rem',
              background: "linear-gradient(90deg,#3b82f6,#a855f7)",
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
              WebkitTextFillColor: 'transparent',
              margin: 0,
              letterSpacing: '.07em',
              display: 'block',
            }}
          >
            Tachyo Research Analytics
          </h1>
          <p
            className="text-lg text-gray-400"
            style={{
              fontFamily: 'Mona Sans, sans-serif',
              fontWeight: 400,
              color: '#a1a1aa',
              marginTop: '0.5rem'
            }}
          >
            Advanced Intelligence Dashboard • Insights into Space Research Trends
          </p>
        </header>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 md:p-8">
        <Card style={{ background: "#FBBF24", border: "2px solid #FBBF24", boxShadow: "0 4px 6px rgba(30, 64, 175, 0.1)", color: "#DBEAFE" }}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-white/90">Total Research Papers</CardTitle>
            <FileText className="w-5 h-5 text-white/70" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-white">{analytics.totalPapers}</div>
            <p className="text-xs text-white/70 mt-1">Comprehensive database</p>
          </CardContent>
        </Card>

        <Card style={{ background: "#EA580C", border: "2px solid #EA580C", boxShadow: "0 4px 6px rgba(30, 64, 175, 0.1)", color: "#DBEAFE" }}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-white/90">Avg Citations</CardTitle>
            <TrendingUp className="w-5 h-5 text-white/70" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-white">17</div>
            <p className="text-xs text-white/70 mt-1">Per paper impact</p>
          </CardContent>
        </Card>

        <Card style={{ background: "#059669", border: "2px solid #059669", boxShadow: "0 4px 6px rgba(30, 64, 175, 0.1)", color: "#DBEAFE" }}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-white/90">Emerging Topics</CardTitle>
            <Sparkles className="w-5 h-5 text-white/70" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-white">{analytics.emergingTopics}</div>
            <p className="text-xs text-white/70 mt-1">Novel research areas</p>
          </CardContent>
        </Card>

        <Card style={{ background: "#DB2777", border: "2px solid #DB2777", boxShadow: "0 4px 6px rgba(30, 64, 175, 0.1)", color: "#DBEAFE" }}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-white/90">Active Researchers</CardTitle>
            <Users className="w-5 h-5 text-white/70" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-white">{analytics.uniqueAuthors}</div>
            <p className="text-xs text-white/70 mt-1">Global contributors</p>
          </CardContent>
        </Card>
      </div>


      <Tabs defaultValue="overview" className="space-y-4">
        <div className="flex justify-center items-center">
          <TabsList className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 p-1">
            <TabsTrigger value="overview" className="data-[state=active]:bg-violet-600/80">Overview</TabsTrigger>
            <TabsTrigger value="topics" className="data-[state=active]:bg-violet-600/80">Topics</TabsTrigger>
            <TabsTrigger value="impact" className="data-[state=active]:bg-violet-600/80">Impact Analysis</TabsTrigger>
            <TabsTrigger value="collaboration" className="data-[state=active]:bg-violet-600/80">Collaboration</TabsTrigger>
            <TabsTrigger value="explorer" className="data-[state=active]:bg-violet-600/80">Explorer</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-violet-400" />
                  Publication Timeline & Impact
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <ComposedChart data={analytics.byYear}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="year" stroke="#94a3b8" />
                    <YAxis yAxisId="left" stroke="#94a3b8" />
                    <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                    <Legend />
                    <Area yAxisId="left" type="monotone" dataKey="count" fill="url(#colorCount)" stroke="#8b5cf6" name="Publications" strokeWidth={2} />
                    <Line yAxisId="right" type="monotone" dataKey="citations" stroke="#06b6d4" name="Total Citations" strokeWidth={3} dot={{ fill: '#06b6d4', r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                  Emerging Research Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analytics.emergingTimeline}>
                    <defs>
                      <linearGradient id="colorEmerging" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.1} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="year" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                    <Legend />
                    <Area type="monotone" dataKey="emerging" stackId="1" stroke="#10b981" fill="url(#colorEmerging)" name="Emerging Topics" />
                    <Area type="monotone" dataKey="total" stackId="2" stroke="#6366f1" fill="#6366f140" name="All Papers" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

        </TabsContent>

        <TabsContent value="topics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-400" />
                  Topic Distribution & Impact
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={analytics.topicData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="topic" angle={-45} textAnchor="end" height={100} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                    <Legend />
                    <Bar dataKey="count" fill="#8b5cf6" name="Papers" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="avgCitations" fill="#06b6d4" name="Avg Citations" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-pink-400" />
                  Topic Performance Radar
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <RadarChart data={analytics.topicData}>
                    <PolarGrid stroke="#475569" />
                    <PolarAngleAxis dataKey="topic" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                    <PolarRadiusAxis stroke="#94a3b8" />
                    <Radar name="Novelty" dataKey="avgNovelty" stroke="#ec4899" fill="#ec4899" fillOpacity={0.6} />
                    <Radar name="Influence" dataKey="avgInfluence" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6} />
                    <Legend />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-xl text-white">Topic Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {analytics.topicData.map((topic, idx) => (
                  <div key={idx} className="bg-gradient-to-br from-slate-800 to-slate-900 p-4 rounded-xl border border-slate-700 hover:border-violet-500 transition-all duration-300 hover:scale-105">
                    <h3 className="text-lg font-semibold text-white mb-2">{topic.topic}</h3>
                    <div className="space-y-1 text-sm">
                      <p className="text-gray-400">Papers: <span className="text-white font-semibold">{topic.count}</span></p>
                      <p className="text-gray-400">Avg Citations: <span className="text-cyan-400 font-semibold">{topic.avgCitations}</span></p>
                      <p className="text-gray-400">Novelty: <span className="text-pink-400 font-semibold">{topic.avgNovelty.toFixed(2)}</span></p>
                      <p className="text-gray-400">Influence: <span className="text-purple-400 font-semibold">{topic.avgInfluence.toFixed(2)}</span></p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="impact" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Topic Impact vs Novelty with Clustering */}
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                  Topic Impact vs Novelty Clusters
                </CardTitle>
                <p className="text-sm text-gray-400 mt-2">Topics grouped by research maturity and innovation level</p>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 60, left: 60 }}>
                    <defs>
                      {/* Quadrant background colors */}
                      <pattern id="highImpact" patternUnits="userSpaceOnUse" width="100%" height="100%">
                        <rect width="100%" height="100%" fill="#8b5cf620" />
                      </pattern>
                      <pattern id="emerging" patternUnits="userSpaceOnUse" width="100%" height="100%">
                        <rect width="100%" height="100%" fill="#06b6d420" />
                      </pattern>
                      <pattern id="established" patternUnits="userSpaceOnUse" width="100%" height="100%">
                        <rect width="100%" height="100%" fill="#10b98120" />
                      </pattern>
                      <pattern id="developing" patternUnits="userSpaceOnUse" width="100%" height="100%">
                        <rect width="100%" height="100%" fill="#f59e0b20" />
                      </pattern>
                    </defs>

                    {/* Quadrant dividers */}
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                    {/* Reference lines to show quadrants */}
                    <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#475569" strokeWidth={2} strokeDasharray="5 5" />
                    <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#475569" strokeWidth={2} strokeDasharray="5 5" />

                    <XAxis
                      type="number"
                      dataKey="avgNovelty"
                      name="Avg Novelty"
                      stroke="#94a3b8"
                      label={{ value: 'Average Novelty Score', position: 'bottom', fill: '#94a3b8', offset: 40 }}
                      domain={[0, 1]}
                    />
                    <YAxis
                      type="number"
                      dataKey="avgInfluence"
                      name="Avg Influence"
                      stroke="#94a3b8"
                      label={{ value: 'Average Influence Score', angle: -90, position: 'left', fill: '#94a3b8', offset: 40 }}
                      domain={[0, 1]}
                    />
                    <Tooltip
                      cursor={{ strokeDasharray: "3 3" }}
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg">
                              <p className="text-white font-semibold text-sm mb-2">{data.topic}</p>
                              <p className="text-gray-400 text-xs">Papers: {data.count}</p>
                              <p className="text-gray-400 text-xs">Novelty: {data.avgNovelty.toFixed(2)}</p>
                              <p className="text-gray-400 text-xs">Influence: {data.avgInfluence.toFixed(2)}</p>
                              <p className="text-gray-400 text-xs">Avg Citations: {data.avgCitations}</p>
                              <div className="mt-2 pt-2 border-t border-slate-700">
                                <p className="text-xs font-semibold text-purple-400">
                                  {data.avgNovelty > 0.5 && data.avgInfluence > 0.5 ? "🔥 High Impact" :
                                    data.avgNovelty > 0.5 && data.avgInfluence <= 0.5 ? "⭐ Emerging" :
                                      data.avgNovelty <= 0.5 && data.avgInfluence > 0.5 ? "✓ Established" :
                                        "→ Developing"}
                                </p>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />

                    {/* Multiple scatter series for different clusters */}
                    <Scatter
                      name="High Impact (Novel + Influential)"
                      data={analytics.topicData.filter(t => t.avgNovelty > 0.5 && t.avgInfluence > 0.5)}
                      fill="#8b5cf6"
                    >
                      {analytics.topicData.filter(t => t.avgNovelty > 0.5 && t.avgInfluence > 0.5).map((entry, index) => (
                        <Cell key={`high-${index}`} fill="#8b5cf6" r={8 + entry.count * 2} />
                      ))}
                    </Scatter>

                    <Scatter
                      name="Emerging (Novel + Growing)"
                      data={analytics.topicData.filter(t => t.avgNovelty > 0.5 && t.avgInfluence <= 0.5)}
                      fill="#06b6d4"
                    >
                      {analytics.topicData.filter(t => t.avgNovelty > 0.5 && t.avgInfluence <= 0.5).map((entry, index) => (
                        <Cell key={`emerging-${index}`} fill="#06b6d4" r={8 + entry.count * 2} />
                      ))}
                    </Scatter>

                    <Scatter
                      name="Established (Influential)"
                      data={analytics.topicData.filter(t => t.avgNovelty <= 0.5 && t.avgInfluence > 0.5)}
                      fill="#10b981"
                    >
                      {analytics.topicData.filter(t => t.avgNovelty <= 0.5 && t.avgInfluence > 0.5).map((entry, index) => (
                        <Cell key={`established-${index}`} fill="#10b981" r={8 + entry.count * 2} />
                      ))}
                    </Scatter>

                    <Scatter
                      name="Developing"
                      data={analytics.topicData.filter(t => t.avgNovelty <= 0.5 && t.avgInfluence <= 0.5)}
                      fill="#f59e0b"
                    >
                      {analytics.topicData.filter(t => t.avgNovelty <= 0.5 && t.avgInfluence <= 0.5).map((entry, index) => (
                        <Cell key={`developing-${index}`} fill="#f59e0b" r={8 + entry.count * 2} />
                      ))}
                    </Scatter>

                    <Legend />
                  </ScatterChart>
                </ResponsiveContainer>

                {/* Cluster Legend */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
                  <div className="bg-violet-900/20 border border-violet-500/50 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full bg-violet-500"></div>
                      <p className="text-white text-sm font-semibold">High Impact</p>
                    </div>
                    <p className="text-xs text-gray-400">Novel & Influential</p>
                  </div>

                  <div className="bg-cyan-900/20 border border-cyan-500/50 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full bg-cyan-500"></div>
                      <p className="text-white text-sm font-semibold">Emerging</p>
                    </div>
                    <p className="text-xs text-gray-400">Novel & Growing</p>
                  </div>

                  <div className="bg-emerald-900/20 border border-emerald-500/50 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                      <p className="text-white text-sm font-semibold">Established</p>
                    </div>
                    <p className="text-xs text-gray-400">Proven Influence</p>
                  </div>

                  <div className="bg-amber-900/20 border border-amber-500/50 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                      <p className="text-white text-sm font-semibold">Developing</p>
                    </div>
                    <p className="text-xs text-gray-400">Building Foundation</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Journal Impact Factor vs Citations */}
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Institution Impact Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart data={analytics.institutionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="institution" angle={-45} textAnchor="end" height={120} stroke="#94a3b8" tick={{ fontSize: 9 }} />
                    <YAxis yAxisId="left" stroke="#94a3b8" />
                    <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                    <Legend />
                    <Bar yAxisId="left" dataKey="papers" fill="#8b5cf6" name="Papers Published" radius={[8, 8, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="avgImpact" stroke="#f59e0b" strokeWidth={3} name="Avg Impact Factor" dot={{ fill: '#f59e0b', r: 5 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Research Metrics Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-br from-violet-900/30 to-purple-900/30 border border-violet-500/50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-white font-semibold">High Impact Research</h4>
                  <Sparkles className="w-6 h-6 text-violet-400" />
                </div>
                <p className="text-sm text-gray-400 mb-2">Papers with novelty & influence 0.6</p>
                <p className="text-4xl text-violet-400 font-bold">
                  {analytics.impactQuadrants.filter(p => p.novelty > 0.6 && p.influence > 0.6).length}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  {((analytics.impactQuadrants.filter(p => p.novelty > 0.6 && p.influence > 0.6).length / analytics.totalPapers) * 100).toFixed(1)}% of total
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-cyan-900/30 to-blue-900/30 border border-cyan-500/50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-white font-semibold">Emerging Research</h4>
                  <TrendingUp className="w-6 h-6 text-cyan-400" />
                </div>
                <p className="text-sm text-gray-400 mb-2">High novelty, developing influence</p>
                <p className="text-4xl text-cyan-400 font-bold">
                  {analytics.impactQuadrants.filter(p => p.novelty > 0.6 && p.influence <= 0.6).length}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  {((analytics.impactQuadrants.filter(p => p.novelty > 0.6 && p.influence <= 0.6).length / analytics.totalPapers) * 100).toFixed(1)}% of total
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-900/30 to-green-900/30 border border-emerald-500/50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-white font-semibold">Established Research</h4>
                  <Award className="w-6 h-6 text-emerald-400" />
                </div>
                <p className="text-sm text-gray-400 mb-2">High influence, proven impact</p>
                <p className="text-4xl text-emerald-400 font-bold">
                  {analytics.impactQuadrants.filter(p => p.influence > 0.6).length}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  {((analytics.impactQuadrants.filter(p => p.influence > 0.6).length / analytics.totalPapers) * 100).toFixed(1)}% of total
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Top Performing Papers Table */}
          <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-xl text-white flex items-center gap-2">
                <Brain className="w-5 h-5 text-purple-400" />
                Top Performing Papers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3">
                {analytics.impactQuadrants
                  .sort((a, b) => (b.novelty + b.influence) - (a.novelty + a.influence))
                  .slice(0, 10)
                  .map((paper, idx) => (
                    <div
                      key={idx}
                      className="bg-gradient-to-r from-slate-800 to-slate-900 p-4 rounded-lg border border-slate-700 hover:border-purple-500 transition-all duration-300"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h4 className="text-white font-semibold text-sm mb-2">{paper.title}</h4>
                          <div className="flex gap-4 text-xs">
                            <span className="text-pink-400">Novelty: {paper.novelty.toFixed(2)}</span>
                            <span className="text-purple-400">Influence: {paper.influence.toFixed(2)}</span>
                            <span className="text-cyan-400">Citations: {paper.citations}</span>
                            <span className="text-gray-400">Year: {paper.year}</span>
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-purple-500 to-pink-500 px-3 py-1 rounded-lg flex-shrink-0">
                          <p className="text-white text-xs font-bold">#{idx + 1}</p>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="collaboration" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* REPLACEMENT 1: Author Publication Count */}
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-400" />
                  Most Prolific Authors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={analytics.authorStats} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis type="number" stroke="#94a3b8" />
                    <YAxis type="category" dataKey="author" stroke="#94a3b8" width={150} tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg">
                              <p className="text-white font-semibold mb-1">{data.author}</p>
                              <p className="text-gray-400 text-sm">Papers: {data.papers}</p>
                              <p className="text-gray-400 text-sm">Citations: {data.citations}</p>
                              <p className="text-gray-400 text-sm">H-Index: {data.hIndex}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend />
                    <Bar dataKey="papers" fill="#8b5cf6" name="Number of Papers" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* REPLACEMENT 2: Top Authors by Topic */}
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Research Contributions by Topic
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={analytics.topicData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="topic" angle={-45} textAnchor="end" height={120} stroke="#94a3b8" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                    <Legend />
                    <Bar dataKey="count" fill="#06b6d4" name="Papers" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Keep the Author Profiles section - this one works fine */}
          <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-xl text-white flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-400" />
                Author Profiles
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {analytics.authorStats.map((author, idx) => (
                  <div
                    key={idx}
                    className="bg-gradient-to-br from-slate-800 to-slate-900 p-5 rounded-xl border border-slate-700 hover:border-blue-500 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-blue-500/20"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-bold text-white">{author.author}</h3>
                      <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-1 rounded-lg">
                        <p className="text-xs text-white font-bold">Papers: {author.papers}</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-400">Total Citations</span>
                        <span className="text-sm font-semibold text-cyan-400">{author.citations}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-400">Avg Citations</span>
                        <span className="text-sm font-semibold text-emerald-400">{author.avgCitations}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-400">H-Index</span>
                        <span className="text-sm font-semibold text-purple-400">{author.hIndex}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="explorer" className="space-y-4">
          <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700/50 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-xl text-white flex items-center gap-2">
                <Search className="w-5 h-5 text-purple-400" />
                Advanced Paper Explorer
              </CardTitle>
              <p className="text-sm text-gray-400 mt-2">
                Search through {papers.length} research papers • {filteredPapers.length} results
              </p>
            </CardHeader>
            <CardContent>
              <div className="mb-6">
                <Input
                  type="text"
                  placeholder="Search by title, abstract, author, or topic..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white placeholder:text-gray-500 focus:border-violet-500 focus:ring-violet-500 text-lg py-6"
                />
              </div>

              <div className="grid grid-cols-1 gap-4">
                {filteredPapers.map((paper) => (
                  <div
                    key={paper.id}
                    className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-xl border border-slate-700 hover:border-violet-500 transition-all duration-300 hover:shadow-xl hover:shadow-violet-500/20"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-lg font-bold text-white flex-1 pr-4">{paper.title}</h3>
                      <div className="flex gap-2 flex-shrink-0">
                        {paper.derived_metrics.is_emerging_topic && (
                          <span className="bg-gradient-to-r from-emerald-500 to-green-500 text-white text-xs px-3 py-1 rounded-full font-semibold flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            Emerging
                          </span>
                        )}
                        <span className="bg-slate-700 text-gray-300 text-xs px-3 py-1 rounded-full font-semibold">
                          {paper.year}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-gray-400 mb-4 line-clamp-2">{paper.abstract}</p>

                    <div className="flex flex-wrap gap-2 mb-4">
                      {paper.authors.slice(0, 3).map((author, idx) => (
                        <span key={idx} className="text-xs bg-blue-900/30 text-blue-300 px-2 py-1 rounded-lg">
                          {author}
                        </span>
                      ))}
                      {paper.authors.length > 3 && (
                        <span className="text-xs bg-blue-900/30 text-blue-300 px-2 py-1 rounded-lg">
                          +{paper.authors.length - 3} more
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-gray-400">
                        <span className="font-semibold text-purple-400">{paper.topic_label}</span> • {paper.institution}
                      </span>
                      <span className="text-sm text-gray-400">{paper.country}</span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                      <div className="bg-slate-700/50 p-2 rounded-lg">
                        <p className="text-xs text-gray-400">Citations</p>
                        <p className="text-lg font-bold text-cyan-400">{paper.citations_count}</p>
                      </div>
                      <div className="bg-slate-700/50 p-2 rounded-lg">
                        <p className="text-xs text-gray-400">Downloads</p>
                        <p className="text-lg font-bold text-emerald-400">{paper.downloads_count}</p>
                      </div>
                      <div className="bg-slate-700/50 p-2 rounded-lg">
                        <p className="text-xs text-gray-400">Impact</p>
                        <p className="text-lg font-bold text-amber-400">{paper.journal_impact_factor.toFixed(1)}</p>
                      </div>
                      <div className="bg-slate-700/50 p-2 rounded-lg">
                        <p className="text-xs text-gray-400">Novelty</p>
                        <p className="text-lg font-bold text-pink-400">{paper.derived_metrics.novelty_score.toFixed(2)}</p>
                      </div>
                      <div className="bg-slate-700/50 p-2 rounded-lg">
                        <p className="text-xs text-gray-400">Influence</p>
                        <p className="text-lg font-bold text-purple-400">{paper.derived_metrics.influential_score.toFixed(2)}</p>
                      </div>
                    </div>

                    {/* PDF Download Button Code */}
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex flex-wrap gap-2 flex-1">
                        {paper.keywords_extracted.slice(0, 5).map((keyword, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-violet-900/30 text-violet-300 px-2 py-1 rounded-lg border border-violet-700/50"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>

                      {paper.pmc_url && (
                        <a
                          href={paper.pmc_url}
                          download // 👈 this triggers the download instead of opening the file
                          className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-violet-500/50 flex-shrink-0"
                        >
                          <FileText className="w-4 h-4" />
                          View Paper
                        </a>
                      )}
                    </div>

                  </div>
                ))}
              </div>

              {filteredPapers.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400 text-lg">No papers found matching your search</p>
                  <p className="text-gray-500 text-sm mt-2">Try different keywords or clear the search</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div >
  );
}