import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const subjects = await prisma.subject.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: {
        categories: {
          include: {
            assignments: true,
          },
        },
      },
    });

    const summaries = subjects.map((subject) => {
      const totals = subject.categories.reduce(
        (acc, category) => {
          category.assignments.forEach((item) => {
            acc.score += item.score;
            acc.outOf += item.outOf;
          });
          return acc;
        },
        { score: 0, outOf: 0 }
      );

      const categorySummaries = subject.categories.map((category) => {
        const totalOutOf = category.assignments.reduce(
          (sum, item) => sum + item.outOf,
          0
        );
        const totalScore = category.assignments.reduce(
          (sum, item) => sum + item.score,
          0
        );
        const percent =
          totalOutOf > 0
            ? Math.round((totalScore / totalOutOf) * 1000) / 10
            : null;
        return {
          weight: category.weight,
          percent,
        };
      });

      const weightedTotal = categorySummaries.reduce((sum, item) => {
        if (item.percent === null) return sum;
        return sum + item.percent * item.weight;
      }, 0);

      const weightSum = categorySummaries.reduce((sum, item) => {
        if (item.percent === null) return sum;
        return sum + item.weight;
      }, 0);

      const weightedPercent =
        weightSum > 0 ? Math.round((weightedTotal / weightSum) * 10) / 10 : null;

      const pointsPercent =
        totals.outOf > 0
          ? Math.round((totals.score / totals.outOf) * 1000) / 10
          : null;

      return {
        id: subject.id,
        name: subject.name,
        gradingMode: subject.gradingMode,
        totals,
        percent: subject.gradingMode === "WEIGHTED" ? weightedPercent : pointsPercent,
      };
    });

    return NextResponse.json({ subjects: summaries });
  } catch {
    return NextResponse.json(
      { error: "Could not load subjects." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const name = body?.name?.toString().trim();
    const gradingMode = body?.gradingMode?.toString();

    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }

    const subject = await prisma.subject.create({
      data: {
        name,
        userId,
        gradingMode: gradingMode === "POINTS" ? "POINTS" : "WEIGHTED",
      },
    });

    return NextResponse.json({ subject }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not create subject." },
      { status: 500 }
    );
  }
}
