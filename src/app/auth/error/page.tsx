import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Access Denied" };

interface ErrorPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function AuthErrorPage({ searchParams }: ErrorPageProps) {
  const params = await searchParams;
  const isAccessDenied = params.error === "AccessDenied";

  return (
    <div
      style={{
        minHeight: "calc(100vh - 52px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div style={{ width: "100%", maxWidth: "420px", textAlign: "center" }}>
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "12px",
            overflow: "hidden",
          }}
        >
          <div style={{ height: "3px", background: "var(--accent)" }} />

          <div style={{ padding: "40px 32px" }}>
            <h1
              style={{
                fontSize: "20px",
                fontWeight: 700,
                color: "var(--text)",
                marginBottom: "12px",
                letterSpacing: "-0.02em",
              }}
            >
              {isAccessDenied ? "UW–Madison Students Only" : "Authentication Error"}
            </h1>

            {isAccessDenied ? (
              <>
                <p style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: 1.65, marginBottom: "24px" }}>
                  wiscourses is only available to students with an active{" "}
                  <strong style={{ color: "var(--text)" }}>@wisc.edu</strong> Google account.
                  Make sure you&apos;re not using a personal Gmail.
                </p>
              </>
            ) : (
              <p style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: 1.65, marginBottom: "24px" }}>
                Something went wrong during sign in. Please try again.
              </p>
            )}

            <Link href="/auth/signin" className="cta-btn">
              Try again
            </Link>
          </div>
        </div>

        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "16px" }}>
          Not affiliated with the University of Wisconsin–Madison
        </p>
      </div>
    </div>
  );
}
