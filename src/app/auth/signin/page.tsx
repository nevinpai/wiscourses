import { signIn } from "@/auth";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to wiscourses with your UW Madison email",
};

interface SignInPageProps {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const callbackUrl = params.callbackUrl ?? "/";
  const error = params.error;

  return (
    <div style={{ minHeight: "calc(100vh - 52px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
      <div style={{ width: "100%", maxWidth: "380px" }}>
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", overflow: "hidden" }}>
          <div style={{ height: "3px", background: "var(--accent)" }} />
          <div style={{ padding: "36px 32px" }}>
            <div style={{ textAlign: "center", marginBottom: "32px" }}>
              <h1 style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.03em", marginBottom: "6px", color: "var(--text)" }}>
                wis<span style={{ color: "var(--accent)" }}>courses</span>
              </h1>
              <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>Sign in with your UW–Madison email</p>
            </div>

            {error && (
              <div style={{ marginBottom: "20px", padding: "10px 14px", background: "rgba(248,113,113,0.07)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: "7px", fontSize: "13px", color: "#f87171" }}>
                {error === "AccessDenied"
                  ? "Access denied — please use a @wisc.edu email address."
                  : "Authentication error. Please try again."}
              </div>
            )}

            <form action={async () => { "use server"; await signIn("google", { redirectTo: callbackUrl }); }}>
              <button type="submit" className="google-btn">
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Continue with Google
              </button>
            </form>

            <div style={{ marginTop: "20px", padding: "12px 14px", background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "7px", fontSize: "12px", color: "var(--text-secondary)", lineHeight: 1.6 }}>
              Only <strong style={{ color: "var(--text)" }}>@wisc.edu</strong> accounts are accepted.
              wiscourses is exclusively for UW–Madison students.
            </div>
          </div>
        </div>

        <p style={{ textAlign: "center", fontSize: "11px", color: "var(--text-muted)", marginTop: "16px" }}>
          Not affiliated with the University of Wisconsin–Madison
        </p>
      </div>
    </div>
  );
}
