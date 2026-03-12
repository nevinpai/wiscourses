"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SearchBar } from "@/components/SearchBar";
import { AuthButton } from "@/components/AuthButton";
import { SessionProvider } from "next-auth/react";

interface NavbarProps {
  session?: {
    user?: {
      id?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  } | null;
}

export function Navbar({ session }: NavbarProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <SessionProvider session={session as Parameters<typeof SessionProvider>[0]["session"]}>
      <nav style={{ position: "sticky", top: 0, zIndex: 50, borderBottom: "1px solid var(--border)", background: "rgba(10,10,10,0.92)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 24px", display: "flex", height: "52px", alignItems: "center", gap: "16px" }}>
          <Link href="/" style={{ fontWeight: 700, fontSize: "16px", letterSpacing: "-0.02em", flexShrink: 0, color: "var(--text)" }}>
            wis<span style={{ color: "var(--accent)" }}>courses</span>
          </Link>

          {!isHome && (
            <div style={{ flex: 1, maxWidth: "480px", margin: "0 auto" }}>
              <SearchBar size="default" placeholder="Search courses…" />
            </div>
          )}

          {isHome && <div style={{ flex: 1 }} />}

          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <Link href="/search" className="nav-link">Courses</Link>
          </div>

          <AuthButton />
        </div>
      </nav>
    </SessionProvider>
  );
}
