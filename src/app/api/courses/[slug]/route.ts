import { NextRequest, NextResponse } from "next/server";
import { searchCourseBySlug } from "@/lib/uw-api";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  try {
    const uwCourse = await searchCourseBySlug(slug);
    if (!uwCourse) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    // Get DB data
    const dbCourse = await prisma.course.findUnique({
      where: { uuid: uwCourse.uuid },
      select: {
        avgRating: true,
        ratingCount: true,
        _count: { select: { comments: true } },
      },
    });

    return NextResponse.json({
      ...uwCourse,
      avgRating: dbCourse?.avgRating ?? null,
      ratingCount: dbCourse?.ratingCount ?? 0,
      commentCount: dbCourse?._count.comments ?? 0,
    });
  } catch (error) {
    console.error("Course fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch course" },
      { status: 500 }
    );
  }
}
