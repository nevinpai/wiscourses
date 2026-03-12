"use client";

import { useState } from "react";

interface StarRatingProps {
  value?: number;
  onChange?: (rating: number) => void;
  readonly?: boolean;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
}

export function StarRating({ value = 0, onChange, readonly = false, size = "md", showValue = false }: StarRatingProps) {
  const [hovered, setHovered] = useState(0);
  const px = size === "lg" ? 26 : size === "md" ? 20 : 16;
  const activeRating = hovered || value;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => !readonly && onChange?.(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          aria-label={`Rate ${star} stars`}
          className="star-btn"
          style={{ cursor: readonly ? "default" : "pointer" }}
        >
          <svg
            width={px}
            height={px}
            viewBox="0 0 24 24"
            fill={star <= activeRating ? "#f59e0b" : "none"}
            stroke={star <= activeRating ? "#f59e0b" : "var(--border)"}
            strokeWidth="1.5"
            style={{ transition: "fill 0.1s, stroke 0.1s" }}
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </button>
      ))}
      {showValue && value > 0 && (
        <span style={{ marginLeft: "4px", fontSize: "13px", fontWeight: 500, color: "var(--text-secondary)" }}>
          {value}.0
        </span>
      )}
    </div>
  );
}
