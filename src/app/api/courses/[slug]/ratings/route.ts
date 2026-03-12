import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { searchCourseBySlug } from "@/lib/uw-api";
import { revalidatePath } from "next/cache";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const session = await auth();

  try {
    const uwCourse = await searchCourseBySlug(slug);
    if (!uwCourse) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const dbCourse = await prisma.course.findUnique({
      where: { uuid: uwCourse.uuid },
      select: { id: true, avgRating: true, ratingCount: true },
    });

    let userRating = null;
    if (session?.user?.id && dbCourse) {
      userRating = await prisma.rating.findUnique({
        where: { userId_courseId: { userId: session.user.id, courseId: dbCourse.id } },
        select: { score: true },
      });
    }

    return NextResponse.json({
      avgRating: dbCourse?.avgRating ?? null,
      ratingCount: dbCourse?.ratingCount ?? 0,
      userRating: userRating?.score ?? null,
    });
  } catch (error) {
    console.error("Rating fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch ratings" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { score, courseId } = await request.json();

    if (typeof score !== "number" || score < 1 || score > 5) {
      return NextResponse.json(
        { error: "Score must be between 1 and 5" },
        { status: 400 }
      );
    }

    let dbCourseId = courseId;

    // Ensure course exists in DB
    if (!dbCourseId) {
      const uwCourse = await searchCourseBySlug(slug);
      if (!uwCourse) {
        return NextResponse.json({ error: "Course not found" }, { status: 404 });
      }
      const dbCourse = await prisma.course.upsert({
        where: { uuid: uwCourse.uuid },
        create: {
          uuid: uwCourse.uuid,
          name: uwCourse.name,
          number: uwCourse.number,
          subjectCode: uwCourse.subjectCode,
          subject: uwCourse.subject,
          credits: uwCourse.credits,
          description: uwCourse.description,
          requisites: uwCourse.requisites,
          breadths: uwCourse.breadths,
          level: uwCourse.level,
          madgradesUrl: uwCourse.madgradesUrl,
        },
        update: {},
        select: { id: true },
      });
      dbCourseId = dbCourse.id;
    }

    // Upsert rating
    await prisma.rating.upsert({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId: dbCourseId,
        },
      },
      create: {
        score,
        userId: session.user.id,
        courseId: dbCourseId,
      },
      update: { score },
    });

    // Recalculate avg
    const ratings = await prisma.rating.findMany({
      where: { courseId: dbCourseId },
      select: { score: true },
    });
    const avgRating = ratings.reduce((s, r) => s + r.score, 0) / ratings.length;

    await prisma.course.update({
      where: { id: dbCourseId },
      data: { avgRating, ratingCount: ratings.length },
    });

    revalidatePath(`/courses/${slug}`);

    return NextResponse.json({ avgRating, ratingCount: ratings.length });
  } catch (error) {
    console.error("Rating submit error:", error);
    return NextResponse.json({ error: "Failed to submit rating" }, { status: 500 });
  }
}
