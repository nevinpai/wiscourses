"use client";

import { signIn, signOut, useSession } from "next-auth/react";
import { useState } from "react";

export function AuthButton() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);

  if (status === "loading") {
    return <div style={{ height: "30px", width: "80px", borderRadius: "6px", background: "var(--bg-card)" }} className="skeleton" />;
  }

  if (session?.user) {
    const initials = session.user.name?.slice(0, 2).toUpperCase() ?? "UW";
    return (
      <div style={{ position: "relative" }}>
        <button className="auth-btn-user" onClick={() => setOpen(!open)}>
          {session.user.image ? (
            <img src={session.user.image} alt="" style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} />
          ) : (
            <div style={{ width: 24, height: 24, borderRadius: "50%", background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: 700, color: "#fff" }}>
              {initials}
            </div>
          )}
          <span style={{ maxWidth: "100px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {session.user.name?.split(" ")[0]}
          </span>
        </button>

        {open && (
          <>
            <div style={{ position: "fixed", inset: 0, zIndex: 10 }} onClick={() => setOpen(false)} />
            <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 20, width: "200px", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "10px", overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>
              <div style={{ padding: "10px 14px", fontSize: "12px", color: "var(--text-secondary)", borderBottom: "1px solid var(--border)" }}>
                {session.user.email}
              </div>
              <button className="dropdown-item" onClick={() => { setOpen(false); signOut({ callbackUrl: "/" }); }}>
                Sign out
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <button className="auth-btn-signin" onClick={() => signIn("google", { callbackUrl: "/" })}>
      Sign in
    </button>
  );
}
