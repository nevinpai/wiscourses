import Link from "next/link";
import { courseToSlug, formatRating } from "@/lib/utils";

interface CourseCardProps {
  name: string;
  number: string;
  subjectCode: string;
  subject: string;
  credits?: string;
  description?: string;
  breadths?: string[];
  avgRating?: number | null;
  ratingCount?: number;
  commentCount?: number;
}

export function CourseCard({
  name,
  number,
  subjectCode,
  subject,
  credits,
  description,
  breadths = [],
  avgRating,
  ratingCount = 0,
  commentCount = 0,
}: CourseCardProps) {
  const slug = courseToSlug(subjectCode, number);
  const hasRating = avgRating != null && ratingCount > 0;

  const ratingColor = !hasRating
    ? "var(--text-muted)"
    : avgRating >= 4 ? "#4ade80"
    : avgRating >= 3 ? "#facc15"
    : "#f87171";

  return (
    <Link href={`/courses/${slug}`} className="course-card-wrap">
      <div className="course-card-inner">
        {/* Top row */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px", marginBottom: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--accent)", background: "var(--accent-dim)", padding: "2px 8px", borderRadius: "4px", letterSpacing: "0.02em" }}>
              {subjectCode} {number}
            </span>
            {credits && (
              <span style={{ fontSize: "11px", color: "var(--text-secondary)", background: "var(--bg-elevated)", padding: "2px 7px", borderRadius: "4px" }}>
                {credits} cr
              </span>
            )}
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontSize: "18px", fontWeight: 700, lineHeight: 1, color: ratingColor }}>
              {hasRating ? formatRating(avgRating) : "—"}
            </div>
            {hasRating && (
              <div style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>
                {ratingCount} {ratingCount === 1 ? "rating" : "ratings"}
              </div>
            )}
          </div>
        </div>

        <h3 style={{ fontSize: "15px", fontWeight: 600, color: "var(--text)", lineHeight: 1.35, marginBottom: "4px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {name}
        </h3>
        <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginBottom: description ? "10px" : "0" }}>
          {subject}
        </p>

        {description && (
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.55, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", marginBottom: (breadths.length > 0 || commentCount > 0) ? "10px" : "0" }}>
            {description}
          </p>
        )}

        {(breadths.length > 0 || commentCount > 0) && (
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            {breadths.slice(0, 2).map((b) => (
              <span key={b} style={{ fontSize: "10px", color: "#60a5fa", background: "rgba(96,165,250,0.1)", padding: "1px 7px", borderRadius: "3px", fontWeight: 500 }}>
                {b}
              </span>
            ))}
            {breadths.length > 2 && (
              <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>+{breadths.length - 2}</span>
            )}
            {commentCount > 0 && (
              <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "auto" }}>
                {commentCount} {commentCount === 1 ? "review" : "reviews"}
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
