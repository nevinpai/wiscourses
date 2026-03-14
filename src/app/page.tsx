import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { CourseCard } from "@/components/CourseCard";
import { prisma } from "@/lib/prisma";

const SUBJECTS = [
  { code: "COMP SCI", name: "Computer Sciences" },
  { code: "MATH", name: "Mathematics" },
  { code: "STAT", name: "Statistics" },
  { code: "ECON", name: "Economics" },
  { code: "PSYCH", name: "Psychology" },
  { code: "CHEM", name: "Chemistry" },
  { code: "BIOL", name: "Biology" },
  { code: "ENGL", name: "English" },
  { code: "HIST", name: "History" },
  { code: "PHYS", name: "Physics" },
  { code: "ECE", name: "Electrical Eng." },
  { code: "ME", name: "Mechanical Eng." },
];

async function getHomeData() {
  try {
    const [recentCourses, topCourses, ratingCount] = await Promise.all([
      prisma.course.findMany({
        where: { ratingCount: { gt: 0 } },
        orderBy: [{ updatedAt: "desc" }],
        take: 6,
        select: {
          id: true, name: true, number: true, subjectCode: true, subject: true,
          credits: true, description: true, breadths: true, avgRating: true,
          ratingCount: true, _count: { select: { comments: true } },
        },
      }),
      prisma.course.findMany({
        where: { ratingCount: { gte: 2 }, avgRating: { gte: 4 } },
        orderBy: [{ avgRating: "desc" }, { ratingCount: "desc" }],
        take: 3,
        select: {
          id: true, name: true, number: true, subjectCode: true, subject: true,
          credits: true, description: true, breadths: true, avgRating: true,
          ratingCount: true, _count: { select: { comments: true } },
        },
      }),
      prisma.rating.count(),
    ]);
    return { recentCourses, topCourses, ratingCount };
  } catch {
    return { recentCourses: [], topCourses: [], ratingCount: 0 };
  }
}

export default async function HomePage() {
  const { recentCourses, topCourses, ratingCount } = await getHomeData();
  const isEmpty = recentCourses.length === 0 && topCourses.length === 0;

  return (
    <div>
      {/* Hero */}
      <section style={{ borderBottom: "1px solid var(--border)", padding: "80px 24px 64px", textAlign: "center" }}>
        <div style={{ maxWidth: "640px", margin: "0 auto" }}>
          <p style={{ fontSize: "12px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "20px" }}>
            UW–Madison
          </p>
          <h1 style={{ fontSize: "clamp(40px, 8vw, 64px)", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.05, marginBottom: "16px", color: "var(--text)" }}>
            wis<span style={{ color: "var(--accent)" }}>courses</span>
          </h1>
          <p style={{ fontSize: "16px", color: "var(--text-secondary)", marginBottom: "36px", lineHeight: 1.6, fontWeight: 300 }}>
            Course ratings and reviews from UW–Madison students.
          </p>
          <SearchBar size="hero" placeholder="Search by course name, number, or subject…" />

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: "8px", marginTop: "16px" }}>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Try:</span>
            {["COMP SCI 577", "MATH 234", "Introduction to Psychology", "Organic Chemistry"].map((ex) => (
              <Link key={ex} href={`/search?q=${encodeURIComponent(ex)}`} className="try-chip">
                {ex}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "48px 24px" }}>

        {/* Browse by Subject */}
        <section style={{ marginBottom: "56px" }}>
          <SectionLabel>Browse by Subject</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "8px" }}>
            {SUBJECTS.map((s) => (
              <Link key={s.code} href={`/search?q=${s.code}&subject=${s.code}`} className="subject-chip">
                <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--accent)", marginBottom: "2px" }}>
                  {s.code}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)", lineHeight: 1.3 }}>
                  {s.name}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Top Rated */}
        {topCourses.length > 0 && (
          <section style={{ marginBottom: "56px" }}>
            <SectionLabel>Top Rated</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "12px" }}>
              {topCourses.map((c) => (
                <CourseCard key={c.id} name={c.name} number={c.number} subjectCode={c.subjectCode}
                  subject={c.subject} credits={c.credits} description={c.description ?? undefined}
                  breadths={c.breadths} avgRating={c.avgRating} ratingCount={c.ratingCount}
                  commentCount={c._count.comments} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Reviewed */}
        {recentCourses.length > 0 && (
          <section style={{ marginBottom: "56px" }}>
            <SectionLabel>Recently Reviewed</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "12px" }}>
              {recentCourses.map((c) => (
                <CourseCard key={c.id} name={c.name} number={c.number} subjectCode={c.subjectCode}
                  subject={c.subject} credits={c.credits} description={c.description ?? undefined}
                  breadths={c.breadths} avgRating={c.avgRating} ratingCount={c.ratingCount}
                  commentCount={c._count.comments} />
              ))}
            </div>
          </section>
        )}

        {/* Empty state */}
        {isEmpty && (
          <section style={{ textAlign: "center", padding: "48px 0 64px" }}>
            <p style={{ fontSize: "15px", color: "var(--text-secondary)", marginBottom: "8px" }}>
              No reviews yet — be the first.
            </p>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "24px" }}>
              Search for a course you&apos;ve taken and leave the first rating.
            </p>
            <Link href="/search?q=COMP%20SCI" className="cta-btn">
              Browse COMP SCI courses
            </Link>
          </section>
        )}

        {ratingCount > 0 && (
          <div style={{ display: "flex", gap: "24px", borderTop: "1px solid var(--border)", paddingTop: "32px", fontSize: "13px", color: "var(--text-muted)" }}>
            <span><strong style={{ color: "var(--text-secondary)" }}>{ratingCount}</strong> ratings submitted</span>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{ fontSize: "13px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-secondary)", marginBottom: "16px" }}>
      {children}
    </h2>
  );
}
