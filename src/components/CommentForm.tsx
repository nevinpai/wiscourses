"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { StarRating } from "@/components/StarRating";

interface CommentFormProps {
  courseId: string;
  slug: string;
  existingComment?: { text: string; rating: number } | null;
  onSuccess?: () => void;
}

export function CommentForm({ courseId, slug, existingComment, onSuccess }: CommentFormProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [rating, setRating] = useState(existingComment?.rating ?? 0);
  const [text, setText] = useState(existingComment?.text ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { router.push(`/auth/signin?callbackUrl=/courses/${slug}`); return; }
    if (rating === 0) { setError("Please select a rating."); return; }
    if (text.trim().length < 10) { setError("Please write at least 10 characters."); return; }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/courses/${slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim(), rating, courseId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to submit");
      }
      setSuccess(true);
      onSuccess?.();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div style={{ padding: "20px", background: "rgba(74,222,128,0.07)", border: "1px solid rgba(74,222,128,0.2)", borderRadius: "8px", textAlign: "center" }}>
        <p style={{ fontSize: "14px", fontWeight: 500, color: "#4ade80", marginBottom: "4px" }}>Review submitted</p>
        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Thank you for helping fellow Badgers.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div>
        <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "8px" }}>
          Rating <span style={{ color: "var(--accent)" }}>*</span>
        </label>
        <StarRating value={rating} onChange={setRating} size="lg" />
      </div>

      <div>
        <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "var(--text-secondary)", marginBottom: "8px" }}>
          Review <span style={{ color: "var(--accent)" }}>*</span>
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Difficulty, workload, what you learned, professor quality…"
          rows={4}
          maxLength={2000}
          className="review-textarea"
        />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px" }}>
          <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Min. 10 characters</span>
          <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{text.length}/2000</span>
        </div>
      </div>

      {error && (
        <div style={{ padding: "10px 14px", background: "rgba(248,113,113,0.07)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: "6px", fontSize: "13px", color: "#f87171" }}>
          {error}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        <button type="submit" disabled={submitting} className="submit-btn">
          {submitting ? "Submitting…" : existingComment ? "Update review" : "Submit review"}
        </button>
        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>as {session?.user?.email}</span>
      </div>
    </form>
  );
}
