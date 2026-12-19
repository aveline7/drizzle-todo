import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/auth";
import { getPrayerTimes, KYRGYZ_CITIES } from "../../../lib/prayer-times";

export async function GET(request) {
  await requireAuth();

  const url = new URL(request.url);
  const city = url.searchParams.get("city") || "Bishkek";
  const date = url.searchParams.get("date") || undefined;

  if (!KYRGYZ_CITIES.includes(city)) {
    return NextResponse.json({ error: "Unsupported city." }, { status: 400 });
  }

  try {
    const result = await getPrayerTimes(city, date);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Unable to load prayer times." },
      { status: 502 }
    );
  }
}
