"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MessageSquare, BookOpen, LogOut, Menu, X } from "lucide-react";

const navLinks = [
  { name: "Overview", href: "/dashboard", icon: Home },
  { name: "Chatbot", href: "/dashboard/chatbot", icon: MessageSquare },
  { name: "Read More", href: "/dashboard/read-more", icon: BookOpen },
  { name: "Knowledge Graph", href: "/dashboard/kgstars", icon: BookOpen }
];

export default function Sidebar() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { data: session } = useSession();
  const pathname = usePathname();

  return (
    <>
      <button
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden p-2"
        style={{
          background: "#0a101b",
          color: "#dbeafe",
          border: "1.5px solid #232b39",
          borderRadius: 12,
          boxShadow: "0 1px 8px rgba(0,0,0,0.3)",
        }}
      >
        {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 lg:static`}
        style={{
          background: "#0a101b",
          color: "#cbd5e1",
          borderRight: "2px solid #232b39",
          fontFamily: "Mona Sans, sans-serif",
        }}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 flex justify-center" style={{ borderBottom: "2px solid #232b39" }}>
          
            <Link href="/" className="inline-block cursor-pointer">
  <img
    src="/logo.png"
    alt="Logo"
    width={120}
    height={40}
  />
</Link>

          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4">
            <ul className="space-y-4">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="block rounded-xl overflow-hidden border shadow-lg transition-transform duration-200 ease-in-out"
                      style={{
                        fontFamily: "Mona Sans, sans-serif",
                        transformOrigin: "center center",
                        transition:
                          "transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease, box-shadow 0.2s ease",
                        boxShadow: isActive
                          ? "0 10px 15px -3px rgba(100, 88, 208, 0.8)"
                          : "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                        willChange: "transform",
                        color: isActive ? "#fff" : "#a1a1aa",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.9rem 1.3rem",
                        fontWeight: 500,
                        fontSize: "1.08rem",
                        background: isActive
                          ? "a1a1aa"
                          : "#222a37",
                        borderColor: isActive ? "#a855f7" : "#232b39",
                        borderWidth: "2px",
                        borderStyle: "solid",
                      }}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{
                          color: isActive ? "#fff" : "#7c8da8"
                        }}
                      />
                      <span>{link.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* User Info & Sign Out */}
          <div
            className="p-4"
            style={{
              borderTop: "2px solid #232b39",
              background: "#0a101b",
              fontFamily: "Mona Sans, sans-serif",
            }}
          >
            {session?.user && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-2">
                  {session.user.image ? (
                    <img
                      src={session.user.image}
                      alt="Profile"
                      className="w-10 h-10 rounded-full border-2"
                      style={{ borderColor: "#a855f7" }}
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-full border-2 flex items-center justify-center"
                      style={{
                        borderColor: "#a855f7",
                        background: "#232b39",
                        color: "#a1a1aa",
                        fontWeight: "bold",
                      }}
                    >
                      {session.user.name?.charAt(0).toUpperCase() || "U"}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: "#d6d6d7" }}
                    >
                      {session.user.name}
                    </p>
                    <p className="text-xs truncate" style={{ color: "#8e8e8e" }}>
                      {session.user.email}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-all duration-300 group"
                  style={{
                    color: "#a855f7",
                    border: "1.1px solid #a855f7",
                    background: "transparent",
                  }}
                >
                  <LogOut className="w-4 h-4" style={{ color: "#a855f7" }} />
                  <span className="text-sm">Sign Out</span>
                </button>
              </div>
            )}

            <p className="text-xs mt-4" style={{ color: "#8e8e8e" }}>
              Powered by NASA Data
            </p>
          </div>
        </div>
      </aside>

      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
          style={{ background: "rgba(10, 16, 27, 0.85)" }}
        />
      )}
    </>
  );
}
