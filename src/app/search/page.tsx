import Link from "next/link";
import { Suspense } from "react";
import { SearchBar } from "@/components/SearchBar";
import { CourseCard } from "@/components/CourseCard";
import { searchCourses, getMadgradesUrl } from "@/lib/uw-api";
import { prisma } from "@/lib/prisma";
import { courseToSlug } from "@/lib/utils";
import type { Metadata } from "next";

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
    subject?: string;
    credits?: string;
    breadth?: string;
  }>;
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const params = await searchParams;
  const q = params.q ?? "";
  return {
    title: q ? `"${q}" — Search` : "Search Courses",
    description: `Search UW Madison courses${q ? ` for "${q}"` : ""}`,
  };
}

async function SearchResults({ query, subject, credits, breadth }: {
  query: string; subject: string; credits: string; breadth: string;
}) {
  if (!query.trim()) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-muted)", fontSize: "15px" }}>
        Enter a search term to find courses
      </div>
    );
  }

  const q = query.trim();

  // Try DB first (fast, uses seeded catalog); fall back to UW API if DB unavailable
  let dbResults: Awaited<ReturnType<typeof prisma.course.findMany>> = [];
  try {
    dbResults = await prisma.course.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { subjectCode: { contains: q, mode: "insensitive" } },
          { number: { contains: q, mode: "insensitive" } },
          { subject: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
        ],
        ...(subject ? { subjectCode: { equals: subject, mode: "insensitive" } } : {}),
        ...(breadth ? { breadths: { has: breadth } } : {}),
      },
      orderBy: [{ ratingCount: "desc" }, { name: "asc" }],
      take: 60,
      select: {
        uuid: true, name: true, number: true, subjectCode: true, subject: true,
        credits: true, description: true, breadths: true, level: true,
        madgradesUrl: true, avgRating: true, ratingCount: true,
        _count: { select: { comments: true } },
      },
    });
  } catch {
    // DB unavailable (e.g. DATABASE_URL not set) — will use UW API below
  }

  let enriched: Array<{
    uuid: string; name: string; number: string; subjectCode: string; subject: string;
    credits: string; description?: string | null; breadths: string[]; level?: string | null;
    madgradesUrl: string; slug: string; avgRating: number | null; ratingCount: number; commentCount: number;
  }>;

  if (dbResults.length >= 3) {
    let filtered = dbResults;
    if (credits) filtered = filtered.filter((c) => { if (credits === "6+") return parseFloat(c.credits) >= 6; return c.credits === credits || c.credits.startsWith(credits); });
    enriched = filtered.map((c) => ({
      ...c,
      madgradesUrl: c.madgradesUrl ?? getMadgradesUrl(c.subjectCode, c.number),
      slug: courseToSlug(c.subjectCode, c.number),
      commentCount: c._count.comments,
    }));
  } else {
    // Fall back to UW API
    let uwCourses = await searchCourses(q, "1264", 60);
    if (subject) uwCourses = uwCourses.filter((c) => c.subjectCode.toUpperCase() === subject.toUpperCase() || c.subject.toLowerCase().includes(subject.toLowerCase()));
    if (credits) uwCourses = uwCourses.filter((c) => { if (credits === "6+") return parseFloat(c.credits) >= 6; return c.credits === credits || c.credits.startsWith(credits); });
    if (breadth) uwCourses = uwCourses.filter((c) => c.breadths.some((b) => b.toLowerCase().includes(breadth.toLowerCase())));

    const uuids = uwCourses.map((c) => c.uuid).filter(Boolean);
    let dbEnrich: Array<{ uuid: string; avgRating: number | null; ratingCount: number; _count: { comments: number } }> = [];
    try {
      dbEnrich = uuids.length > 0
        ? await prisma.course.findMany({ where: { uuid: { in: uuids } }, select: { uuid: true, avgRating: true, ratingCount: true, _count: { select: { comments: true } } } })
        : [];
    } catch {
      // DB unavailable — continue without ratings
    }
    const dbMap = new Map(dbEnrich.map((c) => [c.uuid, c]));
    enriched = uwCourses.map((c) => {
      const db = dbMap.get(c.uuid);
      return { ...c, slug: courseToSlug(c.subjectCode, c.number), avgRating: db?.avgRating ?? null, ratingCount: db?.ratingCount ?? 0, commentCount: db?._count.comments ?? 0 };
    });
  }

  const total = enriched.length;

  if (enriched.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <p style={{ fontSize: "15px", color: "var(--text-secondary)", marginBottom: "6px" }}>No courses found for &ldquo;{query}&rdquo;</p>
        <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Try a different search term or remove filters</p>
      </div>
    );
  }

  return (
    <div>
      <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "20px" }}>
        <strong style={{ color: "var(--text)", fontWeight: 600 }}>{total}</strong>{" "}
        {total === 1 ? "course" : "courses"} for <span style={{ color: "var(--text)" }}>&ldquo;{query}&rdquo;</span>
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {enriched.map((course, index) => (
          <CourseCard
            key={`${course.uuid}-${course.subjectCode}-${course.number}-${index}`}
            name={course.name}
            number={course.number}
            subjectCode={course.subjectCode}
            subject={course.subject}
            credits={course.credits}
            description={course.description ?? undefined}
            breadths={course.breadths}
            avgRating={course.avgRating}
            ratingCount={course.ratingCount}
            commentCount={course.commentCount}
          />
        ))}
      </div>
    </div>
  );
}

const CREDIT_OPTIONS = ["1", "2", "3", "4", "5", "6+"];
const BREADTH_OPTIONS = [
  "Ethnic Studies", "Humanities", "Natural Sciences",
  "Social Studies", "Quantitative Reasoning", "Communication",
];

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = params.q ?? "";
  const subject = params.subject ?? "";
  const credits = params.credits ?? "";
  const breadth = params.breadth ?? "";

  return (
    <div>
      {/* Search bar row */}
      <div style={{ borderBottom: "1px solid var(--border)", padding: "16px 24px", background: "var(--bg-elevated)" }}>
        <div style={{ maxWidth: "680px", margin: "0 auto" }}>
          <SearchBar size="default" defaultValue={query} placeholder="Search courses…" />
        </div>
      </div>

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "32px 24px", display: "flex", gap: "40px", alignItems: "flex-start" }}>
        {/* Filters sidebar */}
        <aside style={{ width: "180px", flexShrink: 0 }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "16px", position: "sticky", top: "68px" }}>
            <p style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "16px" }}>
              Filters
            </p>

            <div style={{ marginBottom: "20px" }}>
              <p style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "8px" }}>Credits</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                {CREDIT_OPTIONS.map((c) => {
                  const isActive = credits === c;
                  const href = isActive
                    ? `/search?q=${encodeURIComponent(query)}`
                    : `/search?q=${encodeURIComponent(query)}&credits=${encodeURIComponent(c)}`;
                  return (
                    <Link key={c} href={href} className={`filter-chip${isActive ? " active" : ""}`}>
                      {c}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <p style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "8px" }}>Breadth</p>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                {BREADTH_OPTIONS.map((b) => {
                  const isActive = breadth === b;
                  const href = isActive
                    ? `/search?q=${encodeURIComponent(query)}`
                    : `/search?q=${encodeURIComponent(query)}&breadth=${encodeURIComponent(b)}`;
                  return (
                    <Link key={b} href={href} className={`filter-row-chip${isActive ? " active" : ""}`}>
                      {isActive && "· "}{b}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Results */}
        <main style={{ flex: 1, minWidth: 0 }}>
          <Suspense
            key={`${query}-${subject}-${credits}-${breadth}`}
            fallback={
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: "100px", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "10px" }} />
                ))}
              </div>
            }
          >
            <SearchResults query={query} subject={subject} credits={credits} breadth={breadth} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
