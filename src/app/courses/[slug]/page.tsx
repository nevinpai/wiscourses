import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { searchCourseBySlug } from "@/lib/uw-api";
import { RatingDisplay } from "@/components/RatingDisplay";
import { MadgradesLink } from "@/components/MadgradesLink";
import { CommentSection } from "@/components/CommentSection";
import { InlineRating } from "@/components/InlineRating";

interface CoursePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await searchCourseBySlug(slug);
  if (!course) return { title: "Course Not Found" };
  return {
    title: `${course.subjectCode} ${course.number} — ${course.name}`,
    description: course.description?.slice(0, 155) ?? `Reviews and ratings for ${course.name} at UW Madison`,
  };
}

async function getCourseData(slug: string) {
  const [session, uwCourse] = await Promise.all([auth(), searchCourseBySlug(slug)]);
  if (!uwCourse) return null;

  let dbCourse = null as Awaited<ReturnType<typeof prisma.course.findUnique>> | null;
  try {
    dbCourse = await prisma.course.findUnique({
      where: { uuid: uwCourse.uuid },
      include: {
        comments: {
          include: { user: { select: { name: true, image: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });
  } catch {
    // DB unavailable — show course from API without reviews
  }

  let userComment = null;
  let userRating = null;

  if (session?.user?.id && dbCourse) {
    try {
      userComment = dbCourse.comments.find((c) => c.userId === session.user.id) ?? null;
      const rating = await prisma.rating.findUnique({
        where: { userId_courseId: { userId: session.user.id, courseId: dbCourse.id } },
      });
      userRating = rating?.score ?? null;
    } catch {
      // DB unavailable
    }
  }

  return { uwCourse, dbCourse, session, userComment, userRating };
}

export default async function CoursePage({ params }: CoursePageProps) {
  const { slug } = await params;
  const data = await getCourseData(slug);
  if (!data) notFound();

  const { uwCourse, dbCourse, session, userComment, userRating } = data;

  // Base comments/ratings from DB
  let comments = (dbCourse?.comments ?? []).map((c) => ({
    id: c.id,
    text: c.text,
    rating: c.rating,
    createdAt: c.createdAt.toISOString(),
    user: c.user,
  }));

  let avgRating = dbCourse?.avgRating ?? null;
  let ratingCount = dbCourse?.ratingCount ?? 0;

  // Local demo-only fallback for COMP SCI 577 and ENGL 150 when no DB reviews
  if (comments.length === 0) {
    if (slug === "comp-sci-577") {
      const demoComments = [
        {
          id: "demo-cs577-1",
          text: "Genuinely one of the best CS courses at UW. The algorithm analysis is rigorous — expect to spend serious time on problem sets. Backtracking and dynamic programming sections are dense but incredibly rewarding.",
          rating: 5,
          user: { name: "Alex Chen", image: null },
        },
        {
          id: "demo-cs577-2",
          text: "Hardest course I’ve taken, but also the one I learned the most from. Problem sets are brutal but make interviews and later classes feel much easier.",
          rating: 4,
          user: { name: "Maya Patel", image: null },
        },
        {
          id: "demo-cs577-3",
          text: "Do not underestimate this class. Exams are tough and you really need to keep up weekly, but it’s amazing prep for big tech interviews.",
          rating: 4,
          user: { name: "Jordan Smith", image: null },
        },
      ];
      comments = demoComments.map((c) => ({
        ...c,
        createdAt: new Date().toISOString(),
      }));
      ratingCount = demoComments.length;
      avgRating =
        demoComments.reduce((sum, c) => sum + c.rating, 0) / demoComments.length;
    } else if (slug === "engl-150") {
      const demoComments = [
        {
          id: "demo-engl150-1",
          text: "Much more useful than I expected from a gen-ed. Lots of focus on revision and argument structure, not just grammar drills.",
          rating: 5,
          user: { name: "Taylor Kim", image: null },
        },
        {
          id: "demo-engl150-2",
          text: "Workload is reasonable — a few major essays with real feedback. Great option if you want to become more confident with academic writing.",
          rating: 4,
          user: { name: "Sam Rivera", image: null },
        },
        {
          id: "demo-engl150-3",
          text: "Peer review is actually helpful here. You get a lot of chances to revise and improve, which made later writing-heavy classes easier.",
          rating: 4,
          user: { name: "Alex Chen", image: null },
        },
      ];
      comments = demoComments.map((c) => ({
        ...c,
        createdAt: new Date().toISOString(),
      }));
      ratingCount = demoComments.length;
      avgRating =
        demoComments.reduce((sum, c) => sum + c.rating, 0) / demoComments.length;
    }
  }

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "32px 24px" }}>
      {/* Breadcrumb */}
      <nav style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "var(--text-muted)", marginBottom: "28px" }}>
        <Link href="/" className="breadcrumb-link">Home</Link>
        <span>/</span>
        <Link href={`/search?q=${uwCourse.subjectCode}&subject=${uwCourse.subjectCode}`} className="breadcrumb-link">
          {uwCourse.subjectCode}
        </Link>
        <span>/</span>
        <span style={{ color: "var(--text)" }}>{uwCourse.subjectCode} {uwCourse.number}</span>
      </nav>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 260px", gap: "28px", alignItems: "flex-start" }}>
        {/* Main content */}
        <div style={{ minWidth: 0 }}>
          {/* Course header */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "24px", marginBottom: "12px" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
              <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--accent)", background: "var(--accent-dim)", padding: "3px 9px", borderRadius: "4px", letterSpacing: "0.03em" }}>
                {uwCourse.subjectCode} {uwCourse.number}
              </span>
              {uwCourse.credits && (
                <span style={{ fontSize: "11px", color: "var(--text-secondary)", background: "var(--bg-elevated)", padding: "3px 9px", borderRadius: "4px", border: "1px solid var(--border)" }}>
                  {uwCourse.credits} credits
                </span>
              )}
              {uwCourse.level && (
                <span style={{ fontSize: "11px", color: "var(--text-secondary)", background: "var(--bg-elevated)", padding: "3px 9px", borderRadius: "4px", border: "1px solid var(--border)" }}>
                  {uwCourse.level}
                </span>
              )}
            </div>

            <h1 style={{ fontSize: "24px", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em", lineHeight: 1.2, marginBottom: "6px" }}>
              {uwCourse.name}
            </h1>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{uwCourse.subject}</p>

            {uwCourse.breadths.length > 0 && (
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "14px" }}>
                {uwCourse.breadths.map((b) => (
                  <span key={b} style={{ fontSize: "11px", color: "#60a5fa", background: "rgba(96,165,250,0.1)", padding: "2px 8px", borderRadius: "4px", fontWeight: 500 }}>
                    {b}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          {uwCourse.description && (
            <InfoSection title="Description">
              <p style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: 1.7 }}>
                {uwCourse.description}
              </p>
            </InfoSection>
          )}

          {/* Requisites */}
          {uwCourse.requisites && (
            <InfoSection title="Requisites">
              <p style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: 1.7 }}>
                {uwCourse.requisites}
              </p>
            </InfoSection>
          )}

          {/* Reviews */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "24px" }}>
            <Suspense fallback={<div style={{ height: "120px" }} className="skeleton" />}>
              <CommentSection
                courseId={dbCourse?.id ?? ""}
                slug={slug}
                comments={comments}
                userComment={userComment ? { ...userComment, createdAt: userComment.createdAt.toString() } : null}
                isLoggedIn={!!session}
              />
            </Suspense>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", position: "sticky", top: "68px" }}>
          {/* Overall Rating */}
          <SideCard label="Overall Rating">
            <div style={{ display: "flex", justifyContent: "center", padding: "10px 0" }}>
              <RatingDisplay avgRating={avgRating} ratingCount={ratingCount} size="lg" />
            </div>
          </SideCard>

          {/* Your Rating */}
          <SideCard label="Your Rating">
            <Suspense fallback={<div style={{ height: "32px" }} />}>
              <InlineRating slug={slug} courseId={dbCourse?.id ?? ""} userRating={userRating} isLoggedIn={!!session} />
            </Suspense>
          </SideCard>

          {/* Grade Distribution */}
          <SideCard label="Grade Distribution">
            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "10px" }}>
              Historical data from madgrades.com
            </p>
            <MadgradesLink url={uwCourse.madgradesUrl} />
          </SideCard>

          {/* Course Info */}
          <SideCard label="Course Info">
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <InfoRow label="Subject" value={uwCourse.subject} />
              <InfoRow label="Number" value={`${uwCourse.subjectCode} ${uwCourse.number}`} />
              {uwCourse.credits && <InfoRow label="Credits" value={uwCourse.credits} />}
              {uwCourse.level && <InfoRow label="Level" value={uwCourse.level} />}
            </div>
          </SideCard>

          <a
            href={`https://public.enroll.wisc.edu/search?courseId=${uwCourse.uuid}`}
            target="_blank"
            rel="noopener noreferrer"
            className="external-link"
          >
            View on Course Search &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}

function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px 24px", marginBottom: "12px" }}>
      <p style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "10px" }}>
        {title}
      </p>
      {children}
    </div>
  );
}

function SideCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "16px" }}>
      <p style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "12px" }}>
        {label}
      </p>
      {children}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
      <span style={{ color: "var(--text-muted)" }}>{label}</span>
      <span style={{ color: "var(--text-secondary)", fontWeight: 500, textAlign: "right", maxWidth: "60%" }}>{value}</span>
    </div>
  );
}
