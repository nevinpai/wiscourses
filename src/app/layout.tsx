import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { auth } from "@/auth";

export const metadata: Metadata = {
  title: {
    default: "wiscourses — UW Madison Course Reviews",
    template: "%s | wiscourses",
  },
  description:
    "Rate and discover UW Madison courses. Read honest reviews from fellow Badgers, see grade distributions, and make informed choices.",
  keywords: ["UW Madison", "courses", "reviews", "ratings", "University of Wisconsin"],
  openGraph: {
    title: "wiscourses — UW Madison Course Reviews",
    description: "Rate and discover UW Madison courses",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
          <Navbar session={session} />
          <main style={{ flex: 1 }}>{children}</main>
          <footer style={{ borderTop: "1px solid var(--border)", marginTop: "auto" }}>
            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                padding: "24px 24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <span style={{ fontWeight: 600, letterSpacing: "-0.01em" }}>
                wis<span style={{ color: "var(--accent)" }}>courses</span>
              </span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "16px",
                  fontSize: "13px",
                  color: "var(--text-secondary)",
                }}
              >
                <span>Not affiliated with UW–Madison</span>
                <span style={{ color: "var(--border)" }}>·</span>
                <a
                  href="https://madgrades.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-hover"
                >
                  Grade data via madgrades.com
                </a>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
