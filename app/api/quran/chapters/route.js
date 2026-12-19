import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/auth";
import { fetchSurahs } from "../../../../lib/quran";

export async function GET() {
  await requireAuth();

  try {
    const surahs = await fetchSurahs();
    return NextResponse.json({ surahs });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Unable to load Surahs." },
      { status: 502 }
    );
  }
}
