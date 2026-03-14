"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface SearchSuggestion {
  slug: string;
  name: string;
  subjectCode: string;
  number: string;
  subject: string;
  avgRating?: number | null;
}

interface SearchBarProps {
  size?: "default" | "hero";
  defaultValue?: string;
  className?: string;
  placeholder?: string;
  onSearch?: (query: string) => void;
}

export function SearchBar({
  size = "default",
  defaultValue = "",
  className,
  placeholder = "Search courses, subjects, or topics...",
  onSearch,
}: SearchBarProps) {
  const [query, setQuery] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.length < 2) { setSuggestions([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/courses/search?q=${encodeURIComponent(q)}&limit=6`);
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.courses ?? []);
      }
    } catch {
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(query), 280);
    return () => clearTimeout(debounceRef.current);
  }, [query, fetchSuggestions]);

  const handleSearch = (q: string = query) => {
    if (!q.trim()) return;
    setSuggestions([]);
    setFocused(false);
    if (onSearch) onSearch(q);
    else router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && suggestions[selectedIndex]) {
        router.push(`/courses/${suggestions[selectedIndex].slug}`);
        setSuggestions([]);
        setFocused(false);
      } else {
        handleSearch();
      }
    } else if (e.key === "Escape") {
      setSuggestions([]);
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown = focused && (suggestions.length > 0 || (loading && query.length >= 2));
  const isHero = size === "hero";

  return (
    <div className={cn("relative w-full", className)}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          background: "var(--bg-input)",
          border: `1px solid ${focused ? "var(--accent)" : "var(--border)"}`,
          borderRadius: isHero ? "10px" : "8px",
          padding: isHero ? "12px 16px" : "7px 12px",
          transition: "border-color 0.15s",
          boxShadow: focused && isHero ? "0 0 0 3px rgba(197,5,12,0.1)" : "none",
        }}
      >
        {/* Search icon as SVG — no external icon library */}
        <svg
          width={isHero ? 18 : 15}
          height={isHero ? 18 : 15}
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ flexShrink: 0 }}
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setSelectedIndex(-1); }}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 180)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            outline: "none",
            color: "var(--text)",
            fontSize: isHero ? "16px" : "14px",
            lineHeight: 1.5,
          }}
        />

        {loading && (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth="2"
            strokeLinecap="round"
            style={{ flexShrink: 0, animation: "spin 0.8s linear infinite" }}
          >
            <path d="M21 12a9 9 0 11-6.219-8.56" />
          </svg>
        )}

        {query && !loading && (
          <button
            type="button"
            onClick={() => { setQuery(""); setSuggestions([]); inputRef.current?.focus(); }}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-muted)",
              padding: "2px",
              display: "flex",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}

        {isHero && (
          <button
            type="button"
            onClick={() => handleSearch()}
            style={{
              background: "var(--accent)",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              padding: "6px 16px",
              fontSize: "14px",
              fontWeight: 500,
              cursor: "pointer",
              flexShrink: 0,
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "var(--accent)")}
          >
            Search
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 50,
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            overflow: "hidden",
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          }}
        >
          {loading && suggestions.length === 0 && (
            <div style={{ padding: "12px 16px", fontSize: "13px", color: "var(--text-secondary)" }}>
              Searching…
            </div>
          )}
          {suggestions.map((s, i) => (
            <button
              key={`${s.slug}-${i}`}
              type="button"
              onClick={() => {
                router.push(`/courses/${s.slug}`);
                setSuggestions([]);
                setFocused(false);
              }}
              style={{
                display: "flex",
                width: "100%",
                alignItems: "center",
                gap: "12px",
                padding: "10px 16px",
                textAlign: "left",
                background: i === selectedIndex ? "var(--bg-elevated)" : "transparent",
                border: "none",
                borderTop: i > 0 ? "1px solid var(--border-muted)" : "none",
                cursor: "pointer",
                transition: "background 0.1s",
                color: "var(--text)",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-elevated)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = i === selectedIndex ? "var(--bg-elevated)" : "transparent")}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--accent)", flexShrink: 0 }}>
                    {s.subjectCode} {s.number}
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {s.name}
                  </span>
                </div>
                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{s.subject}</span>
              </div>
              {s.avgRating != null && (
                <span style={{ fontSize: "12px", fontWeight: 600, color: "#f59e0b", flexShrink: 0 }}>
                  {s.avgRating.toFixed(1)}
                </span>
              )}
            </button>
          ))}
          {suggestions.length > 0 && (
            <button
              type="button"
              onClick={() => handleSearch()}
              style={{
                display: "flex",
                width: "100%",
                alignItems: "center",
                gap: "8px",
                padding: "9px 16px",
                background: "transparent",
                border: "none",
                borderTop: "1px solid var(--border)",
                cursor: "pointer",
                fontSize: "12px",
                color: "var(--accent)",
                transition: "background 0.1s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-elevated)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              See all results for &ldquo;{query}&rdquo;
            </button>
          )}
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
