import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = body?.token?.toString().trim();
    const password = body?.password?.toString();

    if (!token || !password || password.length < 8) {
      return NextResponse.json(
        { error: "Token and a password (8+ chars) are required." },
        { status: 400 }
      );
    }

    const record = await prisma.resetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record || record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Invalid or expired token." }, { status: 400 });
    }

    const passwordHash = await hash(password, 12);
    await prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    });

    await prisma.resetToken.delete({ where: { token } });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Could not reset password." },
      { status: 500 }
    );
  }
}
