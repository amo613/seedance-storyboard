import { NextRequest, NextResponse } from "next/server";
import { getAllScenes, upsertScene, deleteAllScenes } from "@/lib/db";

// GET — load all scenes (called on app start)
export async function GET() {
  try {
    const scenes = getAllScenes();
    return NextResponse.json({ scenes });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// POST — bulk upsert (save all scenes)
export async function POST(req: NextRequest) {
  try {
    const { scenes } = await req.json();
    if (!Array.isArray(scenes)) {
      return NextResponse.json({ error: "scenes must be an array" }, { status: 400 });
    }
    for (const s of scenes) {
      upsertScene(s);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// DELETE — clear all scenes
export async function DELETE() {
  try {
    deleteAllScenes();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
