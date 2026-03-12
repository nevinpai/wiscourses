import { formatRating } from "@/lib/utils";

interface RatingDisplayProps {
  avgRating?: number | null;
  ratingCount?: number;
  size?: "sm" | "md" | "lg";
  showCount?: boolean;
}

export function RatingDisplay({
  avgRating,
  ratingCount = 0,
  size = "md",
  showCount = true,
}: RatingDisplayProps) {
  const hasRating = avgRating != null && ratingCount > 0;

  const ratingColor = !hasRating
    ? "var(--text-muted)"
    : avgRating >= 4
    ? "#4ade80"
    : avgRating >= 3
    ? "#facc15"
    : "#f87171";

  const numberSize = size === "lg" ? "52px" : size === "md" ? "36px" : "24px";
  const labelSize = size === "lg" ? "13px" : "12px";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
      <div
        style={{
          fontSize: numberSize,
          fontWeight: 700,
          color: ratingColor,
          lineHeight: 1,
          letterSpacing: "-0.02em",
        }}
      >
        {hasRating ? formatRating(avgRating) : "—"}
      </div>

      {/* Stars */}
      {hasRating && (
        <div style={{ display: "flex", gap: "2px" }}>
          {[1, 2, 3, 4, 5].map((s) => (
            <svg
              key={s}
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={s <= Math.round(avgRating) ? "#f59e0b" : "var(--bg-elevated)"}
              stroke={s <= Math.round(avgRating) ? "#f59e0b" : "var(--border)"}
              strokeWidth="1.5"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          ))}
        </div>
      )}

      {showCount && (
        <span style={{ fontSize: labelSize, color: "var(--text-secondary)" }}>
          {hasRating ? `${ratingCount} ${ratingCount === 1 ? "rating" : "ratings"}` : "No ratings yet"}
        </span>
      )}
    </div>
  );
}
