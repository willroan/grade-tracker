import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const name = body?.name?.toString().trim();
  const categoryId = body?.categoryId?.toString();
  const score = Number(body?.score);
  const outOf = Number(body?.outOf);

  if (!name || !categoryId || Number.isNaN(score) || Number.isNaN(outOf)) {
    return NextResponse.json(
      { error: "Name, category, score, and outOf are required." },
      { status: 400 }
    );
  }

  if (outOf <= 0) {
    return NextResponse.json(
      { error: "outOf must be greater than 0." },
      { status: 400 }
    );
  }

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
  });

  if (!category || category.userId !== userId) {
    return NextResponse.json({ error: "Invalid category." }, { status: 404 });
  }

  const assignment = await prisma.assignment.create({
    data: {
      name,
      score,
      outOf,
      categoryId,
    },
  });

  return NextResponse.json({ assignment }, { status: 201 });
}
