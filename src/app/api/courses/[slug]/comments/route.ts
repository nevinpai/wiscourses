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

  try {
    const uwCourse = await searchCourseBySlug(slug);
    if (!uwCourse) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const dbCourse = await prisma.course.findUnique({
      where: { uuid: uwCourse.uuid },
      select: { id: true },
    });

    if (!dbCourse) {
      return NextResponse.json({ comments: [] });
    }

    const comments = await prisma.comment.findMany({
      where: { courseId: dbCourse.id },
      include: {
        user: {
          select: { name: true, image: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ comments });
  } catch (error) {
    console.error("Comments fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 });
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
    const { text, rating, courseId } = await request.json();

    if (!text || typeof text !== "string" || text.trim().length < 10) {
      return NextResponse.json(
        { error: "Review must be at least 10 characters" },
        { status: 400 }
      );
    }

    if (typeof rating !== "number" || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    let dbCourseId = courseId;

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

    // Upsert comment
    const comment = await prisma.comment.upsert({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId: dbCourseId,
        },
      },
      create: {
        text: text.trim(),
        rating,
        userId: session.user.id,
        courseId: dbCourseId,
      },
      update: {
        text: text.trim(),
        rating,
      },
      include: {
        user: { select: { name: true, image: true } },
      },
    });

    // Also upsert the rating
    await prisma.rating.upsert({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId: dbCourseId,
        },
      },
      create: {
        score: rating,
        userId: session.user.id,
        courseId: dbCourseId,
      },
      update: { score: rating },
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

    return NextResponse.json({ comment });
  } catch (error) {
    console.error("Comment submit error:", error);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
