import { Prisma } from "@/app/generated/prisma";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { Chat, GoogleGenAI } from "@google/genai";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const ai = GEMINI_API_KEY && GEMINI_API_KEY !== "your-gemini-api-key-here" ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

export const GET = async (req: NextRequest, { params }: { params: Promise<{ characterId: string }> }) => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { characterId } = await params;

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

  const chats = await prisma.message.findMany({
    where: {
      characterId,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  return NextResponse.json(chats);
};

export const POST = async (req: NextRequest, { params }: { params: Promise<{ characterId: string }> }) => {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { characterId } = await params;
  const body = await req.json();
  const { content } = body;

  // Check if character belongs to user
  const character = await prisma.character.findFirst({
    where: {
      id: characterId,
      userId: session!.user.id,
    },
  });

  if (!character) {
    return NextResponse.json({ message: "Character not found or access denied!" }, { status: 404 });
  }

  const messages = await prisma.message.findMany({
    where: {
      characterId,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  let responseText: string;

  if (!ai) {
    // Mock response for testing without API key
    responseText = `Hello! I'm ${character.name}. ${character.greetingText || "How can I help you?"}`;
  } else {
    let chat: Chat | undefined;

    // CHATLAAGUI BOL SETUP HIIH HESEG
    if (messages.length === 0) {
      chat = ai.chats.create({
        model: "gemini-2.0-flash",
        history: [
          { role: "user", parts: [{ text: character.basePrompt || "You are a helpful AI assistant." }] },
          { role: "model", parts: [{ text: character.greetingText || "Hello! How can I help you today?" }] },
        ],
      });
    } else {
      const history = [
        { role: "user", parts: [{ text: character.basePrompt || "You are a helpful AI assistant." }] },
        { role: "model", parts: [{ text: character.greetingText || "Hello! How can I help you today?" }] },
      ];

      messages.forEach((message) => {
        history.push({ role: message.role as "user" | "model", parts: [{ text: message.content || "" }] });
      });

      chat = ai.chats.create({
        model: "gemini-2.0-flash",
        history,
      });
    }

    const chatResponse = await chat.sendMessage({
      message: content,
    });
    responseText = chatResponse.text!;
  }
  await prisma.message.create({
    data: {
      character: {
        connect: {
          id: characterId,
        },
      },
      user: {
        connect: {
          id: session!.user.id,
        },
      },
      content,
      role: "user",
    },
  });
  const savedResponse = await prisma.message.create({
    data: {
      character: {
        connect: {
          id: characterId,
        },
      },
      user: {
        connect: {
          id: session!.user.id,
        },
      },
      content: responseText,
      role: "model",
    },
    include: { character: true },
  });
  return NextResponse.json(savedResponse);
};