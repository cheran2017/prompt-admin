import { NextResponse } from "next/server";

import { getPrompt } from "@/lib/store";

type Props = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: Props) {
  const { id } = await params;
  const prompt = await getPrompt(id);
  if (!prompt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(prompt);
}
