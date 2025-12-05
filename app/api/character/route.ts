import { Prisma } from "@/app/generated/prisma";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const GET = async () => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const characters = await prisma.character.findMany({
    where: {
      userId: session.user.id,
    },
  });
  return NextResponse.json(characters);
};

export const POST = async (req: NextRequest) => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const data: Prisma.CharacterCreateInput = {
    ...body,
    userId: session.user.id,
  };

  const character = await prisma.character.create({
    data,
  });
  return NextResponse.json(character);
};

export const PUT = async (req: NextRequest) => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "ID is required" }, { status: 400 });
  }

  const data: Prisma.CharacterUpdateInput = await req.json();

  try {
    // Check if character belongs to user
    const existingCharacter = await prisma.character.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingCharacter) {
      return NextResponse.json({ error: "Character not found or access denied" }, { status: 404 });
    }

    const character = await prisma.character.update({
      where: { id },
      data,
    });
    return NextResponse.json(character);
  } catch (error) {
    console.error("Failed to update character:", error);
    return NextResponse.json({ error: "Failed to update character" }, { status: 500 });
  }
};

export const DELETE = async (req: NextRequest) => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "ID is required" }, { status: 400 });
  }

  try {
    // Check if character belongs to user
    const existingCharacter = await prisma.character.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!existingCharacter) {
      return NextResponse.json({ error: "Character not found or access denied" }, { status: 404 });
    }

    // First delete all messages for this character
    await prisma.message.deleteMany({
      where: { characterId: id },
    });

    // Then delete the character
    await prisma.character.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete character:", error);
    return NextResponse.json({ error: "Failed to delete character" }, { status: 500 });
  }
};
