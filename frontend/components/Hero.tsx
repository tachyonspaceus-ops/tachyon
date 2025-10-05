"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";

const EarthCanvas = dynamic(() => import("./EarthCanvas"), { ssr: false });

const Hero: React.FC = () => {
  const { data: session, status } = useSession();

  return (
    <section className="relative h-screen flex items-center justify-center bg-black">
      {/* Logo Top Left - name is now 'Tachyons' */}
      <div className="absolute top-6 left-6 z-20 flex items-center" style={{ minWidth: 480 }}>
        <svg width="180" height="85" viewBox="0 0 220 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Saturn ring and decoration */}
          <ellipse cx="110" cy="40" rx="75" ry="25" stroke="#e0e7ef" strokeWidth="2" transform="rotate(-15 110 40)" />
          <circle cx="45" cy="28" r="4" fill="#e0e7ef" />
          <path d="M49 30 Q70 55 140 65" stroke="#e0e7ef" strokeWidth="2" fill="none" />
          <circle cx="25" cy="10" r="1.5" fill="#e0e7ef" />
          <circle cx="38" cy="6" r="1" fill="#e0e7ef" />
          <circle cx="60" cy="12" r="1" fill="#e0e7ef" />
          <circle cx="185" cy="18" r="1.5" fill="#e0e7ef" />
          <circle cx="205" cy="32" r="1.5" fill="#e0e7ef" />
          {/* Change ONLY here: */}
          <text x="110" y="48" fontFamily="Metrophobic, Mona Sans, Inter, sans-serif" fontWeight="bold" fontSize="" fill="#fff" textAnchor="middle">Tachyon</text>
          <text x="110" y="68" fontFamily="Mona Sans, Inter, sans-serif" fontSize="12" fill="#e0e7ef" textAnchor="middle">Powered by NASA</text>
        </svg>
      </div>

      {/* User Info or Login Top Right */}
      <div className="absolute top-6 right-6 z-20">
        {status === "loading" ? (
          <div className="bg-white/10 text-white px-4 py-2 rounded-full" style={{ fontFamily: "Mona Sans, Inter, sans-serif" }}>
            Loading...
          </div>
        ) : session ? (
          <div className="flex items-center gap-3">
            {session.user?.image ? (
              <img
                src={session.user.image}
                alt="Profile"
                className="w-10 h-10 rounded-full border-2 border-white"
              />
            ) : (
              <div className="w-10 h-10 rounded-full border-2 border-white bg-blue-600 flex items-center justify-center text-white font-semibold" style={{ fontFamily: "Mona Sans, Inter, sans-serif" }}>
                {session.user?.name?.charAt(0).toUpperCase() || "U"}
              </div>
            )}
            <span className="text-white font-medium hidden md:block" style={{ fontFamily: "Mona Sans, Inter, sans-serif" }}>
              {session.user?.name}
            </span>
            <button
              onClick={() => signOut({ callbackUrl: '/' })}
              style={{  padding: "0.4rem 1.1rem",
              color:"#8b97a6",
              fontWeight: 600,
              background: "transparent",
              border: "2px solid #fff",
              borderRadius: 16,
              fontFamily: "Mona Sans, sans-serif",
              fontSize: ".97rem",
              transition: "all .18s"}}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button
            onClick={() => signIn("google")}
            className="bg-transparent border-2 border-white hover:bg-white/10 text-white px-6 py-2 rounded-full font-semibold shadow transition flex items-center gap-2"
            style={{ padding: "0.4rem 1.1rem",
              color:"#8b97a6",
              fontWeight: 600,
              background: "transparent",
              border: "2px solid #fff",
              borderRadius: 16,
              fontFamily: "Mona Sans, sans-serif",
              fontSize: ".97rem",
              transition: "all .18s" }}
          >
            Login / Sign Up
          </button>
        )}
      </div>

      {/* Earth Background */}
      <div className="absolute inset-0"><EarthCanvas /></div>

      {/* Heading and CTA */}
      <div className="relative z-10 text-center px-6 max-w-4xl">
        <h1
  className="text-3xl font-bold drop-shadow-lg"
  style={{ 
    fontFamily: "Metrophobic, sans-serif", 
    color: '#fff' 
  }}
>
  Research at{" "}
  <span
    style={{
      background: "linear-gradient(90deg, #3b82f6, #a855f7)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
      backgroundClip: "text",
      fontWeight: 700,
      display: "inline-block"
    }}
  >
    Tachyon
  </span>{" "}
  Speed
</h1>

        <p
          className="mt-2 text-sm md:text-2xl"
          style={{ fontFamily: "Mona Sans, sans-serif", color: '#a1a1aa' }}
        >
          Ask questions, get insights, explore connections
        </p>
        {status === "loading" ? (
          <button
            className="mt-8 px-6 py-3 rounded-lg text-sm font-semibold uppercase tracking-widest transition duration-300 opacity-50 cursor-not-allowed"
            style={{
              padding: "0.4rem 1.1rem",
              color:"#fff",
              fontWeight: "600",
              background:"linear-gradient(90deg,#3b82f6,#a855f7)",
              border: "2px solid #fff",
              borderRadius: 16,
              fontFamily: "Mona Sans, sans-serif",
              fontSize: ".97rem",
              transition: "all .18s"
            }}
            disabled
          >
            Loading...
          </button>
        ) : session ? (
          <Link href="/dashboard">
            <button
              className="mt-8 px-6 py-3 rounded-lg text-sm font-semibold uppercase tracking-widest transition duration-300"
              style={{
              padding: "0.4rem 1.1rem",
              color:"#fff",
              fontWeight: "600",
              background:"linear-gradient(90deg,#3b82f6,#a855f7)",
              border: "2px solid #fff",
              borderRadius: 16,
              fontFamily: "Mona Sans, sans-serif",
              fontSize: ".97rem",
              transition: "all .18s"
              }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 10px 28px var(--ring)')}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 6px 18px var(--ring)')}
            >
              Get Started
            </button>
          </Link>
        ) : (
          <button
            onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
            className="mt-8 px-6 py-3 rounded-lg text-sm font-semibold uppercase tracking-widest transition duration-300"
            style={{
              padding: "0.4rem 1.1rem",
              color:"#fff",
              fontWeight: "600",
              background:"linear-gradient(90deg,#3b82f6,#a855f7)",
              border: "2px solid #fff",
              borderRadius: 16,
              fontFamily: "Mona Sans, sans-serif",
              fontSize: ".97rem",
              transition: "all .18s"
            }}
            onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 10px 28px var(--ring)')}
            onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 6px 18px var(--ring)')}
          >
            Get Started
          </button>
        )}
      </div>
    </section>
  );
};

export default Hero;
