import { Prisma } from "@/app/generated/prisma";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const GET = async (req: NextRequest) => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const characterId = searchParams.get("characterId");

  if (!characterId) {
    return NextResponse.json({ error: "characterId is required" }, { status: 400 });
  }

  try {
    // Check if character belongs to user
    const character = await prisma.character.findFirst({
      where: {
        id: characterId,
        userId: session!.user.id,
      },
    });

    if (!character) {
      return NextResponse.json({ error: "Character not found or access denied" }, { status: 404 });
    }

    const messages = await prisma.message.findMany({
      where: { characterId },
      include: { character: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(messages);
  } catch (error) {
    console.error("Failed to fetch messages:", error);
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
};

export const POST = async (req: NextRequest) => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  try {
    // Check if character belongs to user
    const character = await prisma.character.findFirst({
      where: {
        id: body.characterId,
        userId: session!.user.id,
      },
    });

    if (!character) {
      return NextResponse.json({ error: "Character not found or access denied" }, { status: 404 });
    }

    const message = await prisma.message.create({
      data: {
        ...body,
        user: {
          connect: {
            id: session!.user.id,
          },
        },
        role: "user", // User messages
      },
      include: { character: true },
    });
    return NextResponse.json(message);
  } catch (error) {
    console.error("Failed to create message:", error);
    return NextResponse.json({ error: "Failed to create message" }, { status: 500 });
  }
};