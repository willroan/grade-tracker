import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const subjectId = new URL(request.url).searchParams.get("subjectId");

  if (!subjectId) {
    return NextResponse.json(
      { error: "subjectId is required." },
      { status: 400 }
    );
  }

  const categories = await prisma.category.findMany({
    where: { userId, subjectId },
    orderBy: { createdAt: "asc" },
    include: {
      assignments: { orderBy: { createdAt: "asc" } },
    },
  });

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const name = body?.name?.toString().trim();
  const weight = Number(body?.weight);
  const subjectId = body?.subjectId?.toString();

  if (!name || Number.isNaN(weight) || weight <= 0 || !subjectId) {
    return NextResponse.json(
      { error: "Name, positive weight, and subjectId are required." },
      { status: 400 }
    );
  }

  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject || subject.userId !== userId) {
    return NextResponse.json({ error: "Invalid subject." }, { status: 404 });
  }

  const category = await prisma.category.create({
    data: {
      name,
      weight,
      userId,
      subjectId,
    },
    include: {
      assignments: true,
    },
  });

  return NextResponse.json({ category }, { status: 201 });
}
