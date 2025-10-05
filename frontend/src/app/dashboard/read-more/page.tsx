"use client";

import { useState, useEffect } from "react";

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

type Publication = {
  id: string;
  title: string;
  source: string;
  date: string;
  year: number;
  category: string;
  description: string;
  link: string;
  tags: string[];
  imageUrl?: string;
};

type ColorScheme = {
  bg: string;
  text: string;
};

const categoryColors: ColorScheme[] = [
  { bg: "#1E40AF", text: "#DBEAFE" }, // Deep Space Blue
  { bg: "#B91C1C", text: "#FEE2E2" }, // Mars Red
  { bg: "#059669", text: "#D1FAE5" }, // Earth Green
  { bg: "#7C3AED", text: "#EDE9FE" }, // Deep Purple (Gas Giants)
  { bg: "#EA580C", text: "#FFEDD5" }, // Jupiter Orange
  { bg: "#0891B2", text: "#CFFAFE" }, // Ice Blue (Uranus)
  { bg: "#FBBF24", text: "#FEF3C7" }, // Saturn Gold/Yellow
  { bg: "#DB2777", text: "#FCE7F3" }, // Pink (Stellar Nurseries)
  { bg: "#DC2626", text: "#FEE2E2" }, // Red Giant Star
];


export default function NASAPublicationsExplorer() {

  if (typeof window !== "undefined" && !document.getElementById("custom-scrollbar-style")) {
    const style = document.createElement('style');
    style.id = 'custom-scrollbar-style';
    style.innerHTML = `
      .custom-scrollbar {
        scrollbar-width: 'none';,
        scrollbar-color: #6366f1 #1e2937;
      }
      .custom-scrollbar::-webkit-scrollbar {
         display: none;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #6366f1;
        border-radius: 5px;
      }
      .custom-scrollbar::-webkit-scrollbar-track {
        background: #1e2937;
      }
    `;
    document.head.appendChild(style);
  }

  const [publications, setPublications] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOption, setSortOption] = useState("recent");
  const [selectedYear, setSelectedYear] = useState("All");

  useEffect(() => {
    async function fetchPublications() {
      try {
        const res = await fetch("/api/rss");
        const data = await res.json();
        setPublications(data);
      } catch (err) {
        console.error("Failed to fetch publications:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchPublications();
  }, []);

  const categories = ["All", ...new Set(publications.map((p) => p.category))];
  const years = Array.from(new Set(publications.map((p) => p.year))).sort((a, b) => b - a);

  const filteredPublications = publications
    .filter(
      (pub) =>
        (selectedCategory === "All" || pub.category === selectedCategory) &&
        (selectedYear === "All" || pub.year.toString() === selectedYear) &&
        (pub.title.toLowerCase().includes(search.toLowerCase()) ||
          pub.source.toLowerCase().includes(search.toLowerCase()) ||
          pub.description.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortOption === "recent") return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortOption === "title") return a.title.localeCompare(b.title);
      return 0;
    });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-blue-500 border-r-transparent mb-4"></div>
          <p className="text-white text-lg" style={{ fontFamily: 'Mona Sans, sans-serif' }}>Loading NASA Publications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8" style={{ fontFamily: 'Mona Sans, sans-serif' }}>
      {/* HEADER */}
      <header className="mb-8 " style={{ textAlign: "left", maxWidth: '100%', margin: "0 auto 2.5rem auto" }}>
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
          Space Explorer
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
          Discover the latest news and research from NASA's missions across the cosmos
        </p>
      </header>

      {/* Search and Filters */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Search publications..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: '1 1 300px',
            padding: '0.75rem 1rem',
            borderRadius: '16px',
            backgroundColor: 'transparent',
            border: '1px solid white',
            color: 'white',
            fontFamily: 'Mona Sans, sans-serif',
            fontSize: '0.95rem',
            outline: 'none'
          }}
        />
        <select
          value={sortOption}
          onChange={(e) => setSortOption(e.target.value)}
          style={{
            padding: '0.75rem 2.5rem 0.75rem 1rem',
            borderRadius: '16px',
            backgroundColor: 'transparent',
            border: '1px solid white',
            color: 'white',
            fontFamily: 'Mona Sans, sans-serif',
            fontSize: '0.95rem',
            outline: 'none',
            minWidth: '150px',
            appearance: 'none',
            backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='white' stroke='white' stroke-width='2' d='M1 1l5 5 5-5'/%3E%3C/svg%3E\")",
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 0.75rem center'

          }}
        >
          <option value="recent" style={{ backgroundColor: '#000' }}>Most Recent</option>
          <option value="title" style={{ backgroundColor: '#000' }}>Title A–Z</option>
        </select>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          style={{
            padding: '0.75rem 2.5rem 0.75rem 1rem',
            borderRadius: '16px',
            backgroundColor: 'transparent',
            border: '1px solid white',
            color: 'white',
            fontFamily: 'Mona Sans, sans-serif',
            fontSize: '0.95rem',
            outline: 'none',
            minWidth: '150px',
            appearance: 'none',
            backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='white' stroke='white' stroke-width='2' d='M1 1l5 5 5-5'/%3E%3C/svg%3E\")",
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 0.75rem center'
          }}
        >
          <option value="All" style={{ backgroundColor: '#000' }}>All Years</option>
          {years.map((year) => (
            <option key={year} value={year} style={{ backgroundColor: '#000' }}>
              {year}
            </option>
          ))}
        </select>
      </div>

      {/* Category Pills */}
      <style>{`
        .pills-wrap {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 2rem;
        }
        .pill-btn {
          font-size: 1rem;
          padding: 0.5rem 1.2rem;
          border-radius: 9999px;
          font-family: 'Mona Sans', 'sans-serif';
          font-weight: bold;
          border-width: 2px;
          border-style: solid;
          transition: all 120ms;
        }
        @media (max-width: 639px) {
          .pill-btn {
            font-size: 0.78rem;
            padding: 0.32rem 0.7rem;
          }
          .pills-wrap {
            gap: 0.27rem;
            margin-bottom: 1rem;
          }
        }
      `}</style>
      <div className="pills-wrap">
        {categories.map((cat, idx) => {
          const isSelected = selectedCategory === cat;
          const colors = categoryColors[idx % categoryColors.length];
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className="pill-btn"
              style={{
                backgroundColor: colors.bg,
                color: colors.text,
                borderColor: isSelected ? colors.text : colors.bg,
                opacity: isSelected ? 1 : 0.82,
                boxShadow: isSelected ? '0 2px 12px rgba(0,0,0,0.07)' : undefined,
                transform: isSelected ? 'scale(1.04)' : undefined,
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Results */}
      <div
        className="custom-scrollbar"
        style={{
          width: '100%',
          maxHeight: '70vh',
          overflowY: 'auto',
          overflowX: 'hidden',
          border: '1px solid transparent',
          paddingRight: 8,
        }}
      >
        <div
          className="responsive-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '1.5rem',
          }}
        >
          <style>{`
            @media (max-width: 768px) {
              .responsive-grid {
                grid-template-columns: 1fr !important;
                gap: 1rem !important;
              }
            }
            @media (min-width: 769px) and (max-width: 1024px) {
              .responsive-grid {
                grid-template-columns: repeat(2, 1fr) !important;
              }
            }
          `}</style>
          {filteredPublications.map(pub => (
            <PublicationCard
              key={pub.id}
              pub={pub}
              colorScheme={categoryColors[categories.indexOf(pub.category) % categoryColors.length]}
            />
          ))}
        </div>
      </div>

      {filteredPublications.length === 0 && (
        <div className="text-center py-16 max-w-6xl mx-auto">
          <p className="text-gray-500 text-lg" style={{ fontFamily: 'Mona Sans, sans-serif' }}>No publications found matching your criteria.</p>
        </div>
      )}
    </div>
  );
}

function PublicationCard({
  pub,
  colorScheme,
}: {
  pub: Publication;
  colorScheme: ColorScheme;
}) {
  return (
    <a
      href={pub.link}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-xl bg-gray-900 hover:bg-gray-800 overflow-hidden border border-gray-800 hover:border-gray-700"
      style={{
        fontFamily: 'Mona Sans, sans-serif',
        transformOrigin: 'center center',
        transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease, box-shadow 0.2s ease',
        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
        willChange: 'transform',
      }}
      onMouseDown={(e) => {
        e.currentTarget.style.transform = 'scale(0.88) rotate(-1deg)';
        e.currentTarget.style.opacity = '0.85';
        e.currentTarget.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.15)';
      }}
      onMouseUp={(e) => {
        e.currentTarget.style.transform = 'scale(1.05) rotate(0deg)';
        e.currentTarget.style.opacity = '1';
        setTimeout(() => {
          e.currentTarget.style.transform = 'scale(1) rotate(0deg)';
        }, 100);
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'scale(1) rotate(0deg)';
        e.currentTarget.style.opacity = '1';
        e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'scale(1.02)';
        e.currentTarget.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.2)';
      }}
    >
      {pub.imageUrl && (
        <div className="w-full h-40 overflow-hidden">
          <img
            src={pub.imageUrl}
            alt={pub.title}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
          />
        </div>
      )}
      <div className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <span
            className="px-3 py-1.5 rounded-full text-xs font-bold"
            style={{
              backgroundColor: colorScheme.bg,
              color: colorScheme.text,
              fontFamily: 'Mona Sans, sans-serif'
            }}
          >
            {pub.category}
          </span>
          <span className="text-xs text-gray-500">{pub.date}</span>
        </div>
        <h2 className="text-lg font-bold mb-2 line-clamp-2 hover:text-blue-400 transition" style={{ fontFamily: 'Metrophobic, sans-serif' }}>
          {pub.title}
        </h2>
        <p className="text-gray-400 text-sm mb-3">{pub.source}</p>
        <p className="line-clamp-3 text-gray-300 text-sm mb-4">{pub.description}</p>
        <div className="flex gap-2 flex-wrap">
          {pub.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-2 py-1 rounded-md text-xs bg-gray-800 text-gray-300 border border-gray-700"
              style={{ fontFamily: 'Mona Sans, sans-serif' }}
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>
    </a>
  );
}