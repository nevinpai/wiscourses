"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StarRating } from "@/components/StarRating";

interface InlineRatingProps {
  slug: string;
  courseId?: string;
  userRating?: number | null;
  isLoggedIn: boolean;
}

export function InlineRating({
  slug,
  courseId,
  userRating: initialRating,
  isLoggedIn,
}: InlineRatingProps) {
  const router = useRouter();
  const [rating, setRating] = useState(initialRating ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(!!initialRating);
  const [error, setError] = useState("");

  const handleRate = async (score: number) => {
    if (!isLoggedIn) {
      router.push(`/auth/signin?callbackUrl=/courses/${slug}`);
      return;
    }
    setRating(score);
    setSubmitting(true);
    setError("");
    setSaved(false);

    try {
      const res = await fetch(`/api/courses/${slug}/ratings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score, courseId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to rate");
      }
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error submitting rating");
      setRating(initialRating ?? 0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <StarRating value={rating} onChange={handleRate} size="md" readonly={submitting} />
      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
        {!isLoggedIn
          ? "Sign in to rate"
          : submitting
          ? "Saving…"
          : saved
          ? "Saved"
          : rating === 0
          ? "Click to rate"
          : ""}
      </span>
      {error && <span style={{ fontSize: "12px", color: "#f87171" }}>{error}</span>}
    </div>
  );
}
