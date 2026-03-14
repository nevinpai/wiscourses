import { NextRequest, NextResponse } from "next/server";
import { searchCourses, getMadgradesUrl } from "@/lib/uw-api";
import { prisma } from "@/lib/prisma";
import { courseToSlug } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("q") ?? "";
  const term = searchParams.get("term") ?? "1264";
  const limit = parseInt(searchParams.get("limit") ?? "20");
  const subject = searchParams.get("subject") ?? "";
  const credits = searchParams.get("credits") ?? "";
  const breadth = searchParams.get("breadth") ?? "";

  if (!query.trim()) {
    return NextResponse.json({ courses: [], total: 0 });
  }

  const q = query.trim();

  // Try DB first (fast, includes seeded catalog); fall back to UW API if unavailable
  let dbResults: Awaited<ReturnType<typeof prisma.course.findMany<object>>> = [];
  try {
    dbResults = await prisma.course.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { subjectCode: { contains: q, mode: "insensitive" } },
          { number: { contains: q, mode: "insensitive" } },
          { subject: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
        ],
        ...(subject ? { subjectCode: { equals: subject, mode: "insensitive" } } : {}),
        ...(breadth ? { breadths: { has: breadth } } : {}),
      },
      orderBy: [{ ratingCount: "desc" }, { name: "asc" }],
      take: limit,
      select: {
        uuid: true, name: true, number: true, subjectCode: true, subject: true,
        credits: true, description: true, breadths: true, level: true,
        madgradesUrl: true, avgRating: true, ratingCount: true,
        _count: { select: { comments: true } },
      },
    });
  } catch {
    // DB unavailable (e.g. DATABASE_URL not set)
  }

  // If DB has enough results, return them directly
  if (dbResults.length >= Math.min(limit, 5)) {
      let filtered = dbResults;
      if (credits) {
        filtered = filtered.filter((c) => {
          if (credits === "6+") return parseFloat(c.credits) >= 6;
          return c.credits === credits || c.credits.startsWith(credits);
        });
      }
      const courses = filtered.map((c) => ({
        uuid: c.uuid,
        name: c.name,
        number: c.number,
        subjectCode: c.subjectCode,
        subject: c.subject,
        credits: c.credits,
        description: c.description,
        breadths: c.breadths,
        level: c.level,
        madgradesUrl: c.madgradesUrl ?? getMadgradesUrl(c.subjectCode, c.number),
        slug: courseToSlug(c.subjectCode, c.number),
        avgRating: c.avgRating,
        ratingCount: c.ratingCount,
        commentCount: c._count.comments,
      }));
      return NextResponse.json({ courses, total: courses.length });
  }

  // Fall back to UW API and enrich with DB ratings when available
  try {
    const uwCourses = await searchCourses(q, term, Math.min(limit * 3, 60));

    let filtered = uwCourses;
    if (subject) filtered = filtered.filter((c) => c.subjectCode.toUpperCase() === subject.toUpperCase() || c.subject.toLowerCase().includes(subject.toLowerCase()));
    if (credits) filtered = filtered.filter((c) => { if (credits === "6+") return parseFloat(c.credits) >= 6; return c.credits === credits || c.credits.startsWith(credits); });
    if (breadth) filtered = filtered.filter((c) => c.breadths.some((b) => b.toLowerCase().includes(breadth.toLowerCase())));

    const sliced = filtered.slice(0, limit);
    const uuids = sliced.map((c) => c.uuid).filter(Boolean);
    let dbEnrich: Array<{ uuid: string; avgRating: number | null; ratingCount: number; _count: { comments: number } }> = [];
    try {
      dbEnrich = uuids.length > 0
        ? await prisma.course.findMany({
            where: { uuid: { in: uuids } },
            select: { uuid: true, avgRating: true, ratingCount: true, _count: { select: { comments: true } } },
          })
        : [];
    } catch {
      // DB unavailable
    }
    const dbMap = new Map(dbEnrich.map((c) => [c.uuid, c]));

    const courses = sliced.map((c) => {
      const db = dbMap.get(c.uuid);
      return { ...c, slug: courseToSlug(c.subjectCode, c.number), avgRating: db?.avgRating ?? null, ratingCount: db?.ratingCount ?? 0, commentCount: db?._count.comments ?? 0 };
    });

    return NextResponse.json({ courses, total: filtered.length });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ courses: [], total: 0 });
  }
}
