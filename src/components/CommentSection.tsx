"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { CommentForm } from "@/components/CommentForm";
import { formatDistanceToNow } from "@/lib/date-utils";

interface Comment {
  id: string;
  text: string;
  rating: number;
  createdAt: string;
  user: { name?: string | null; image?: string | null };
}

interface CommentSectionProps {
  courseId: string;
  slug: string;
  comments: Comment[];
  userComment?: Comment | null;
}

export function CommentSection({ courseId, slug, comments, userComment }: CommentSectionProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
        <p style={{ fontSize: "13px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)" }}>
          Reviews{comments.length > 0 && ` (${comments.length})`}
        </p>

        {session ? (
          !userComment && (
            <button
              onClick={() => setShowForm(!showForm)}
              className={showForm ? "review-btn-cancel" : "review-btn-primary"}
            >
              {showForm ? "Cancel" : "Write a review"}
            </button>
          )
        ) : (
          <button className="signin-btn" onClick={() => router.push(`/auth/signin?callbackUrl=/courses/${slug}`)}>
            Sign in to review
          </button>
        )}
      </div>

      {/* Your review */}
      {session && userComment && (
        <div style={{ border: "1px solid rgba(197,5,12,0.25)", borderRadius: "8px", marginBottom: "16px", overflow: "hidden" }}>
          <div style={{ padding: "8px 16px", background: "rgba(197,5,12,0.07)", borderBottom: "1px solid rgba(197,5,12,0.15)" }}>
            <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--accent)", letterSpacing: "0.05em", textTransform: "uppercase" }}>
              Your review
            </span>
          </div>
          <div style={{ padding: "0 4px" }}>
            <CommentCard comment={userComment} />
          </div>
          <div style={{ padding: "0 16px 12px" }}>
            {!showForm ? (
              <button onClick={() => setShowForm(true)} style={{ fontSize: "12px", color: "var(--accent)", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                Edit review
              </button>
            ) : (
              <div style={{ marginTop: "12px" }}>
                <CommentForm courseId={courseId} slug={slug} existingComment={userComment} onSuccess={() => setShowForm(false)} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* New review form */}
      {session && !userComment && showForm && (
        <div style={{ marginBottom: "20px" }}>
          <CommentForm courseId={courseId} slug={slug} onSuccess={() => setShowForm(false)} />
        </div>
      )}

      {/* Sign-in prompt */}
      {!session && (
        <div style={{ border: "1px dashed var(--border)", borderRadius: "8px", padding: "28px", textAlign: "center", marginBottom: comments.length > 0 ? "20px" : "0" }}>
          <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "4px" }}>
            Share your experience
          </p>
          <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            Sign in with your @wisc.edu email to leave a review
          </p>
        </div>
      )}

      {/* Comments list */}
      {comments.length > 0 && (
        <div>
          {comments
            .filter((c) => c.id !== userComment?.id)
            .map((comment, i, arr) => (
              <div key={comment.id}>
                {i === 0 && <div style={{ height: "1px", background: "var(--border-muted)", marginBottom: "4px" }} />}
                <CommentCard comment={comment} />
                {i < arr.length - 1 && <div style={{ height: "1px", background: "var(--border-muted)" }} />}
              </div>
            ))}
        </div>
      )}

      {comments.length === 0 && !showForm && !userComment && (
        <p style={{ textAlign: "center", fontSize: "14px", color: "var(--text-muted)", padding: "32px 0 8px" }}>
          No reviews yet
        </p>
      )}
    </div>
  );
}

function CommentCard({ comment }: { comment: Comment }) {
  const initials = comment.user.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) ?? "?";

  return (
    <div style={{ padding: "14px 4px", display: "flex", gap: "12px" }}>
      <div style={{ flexShrink: 0 }}>
        {comment.user.image ? (
          <img src={comment.user.image} alt="" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }} />
        ) : (
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--bg-elevated)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: 600, color: "var(--text-secondary)" }}>
            {initials}
          </div>
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "6px" }}>
          <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)" }}>
            {comment.user.name ?? "Anonymous"}
          </span>
          <div style={{ display: "flex", gap: "1px" }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <svg key={s} width="12" height="12" viewBox="0 0 24 24"
                fill={s <= comment.rating ? "#f59e0b" : "none"}
                stroke={s <= comment.rating ? "#f59e0b" : "var(--border)"}
                strokeWidth="1.5">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            ))}
            <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "4px" }}>{comment.rating}/5</span>
          </div>
          <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "auto" }}>
            {formatDistanceToNow(new Date(comment.createdAt))}
          </span>
        </div>
        <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
          {comment.text}
        </p>
      </div>
    </div>
  );
}
