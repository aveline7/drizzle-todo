import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { prayerTimesCache } from "../src/db/schema";

export const KYRGYZ_CITIES = [
  "Bishkek",
  "Osh",
  "Jalal-Abad",
  "Chuy",
  "Naryn",
  "Issyk-Kul",
  "Talas",
  "Batken",
];

export const KYRGYZ_COORDINATES = {
  Bishkek: { latitude: 42.8746, longitude: 74.5698 },
  Osh: { latitude: 40.5283, longitude: 72.7985 },
  "Jalal-Abad": { latitude: 40.9333, longitude: 72.9 },
  Chuy: { latitude: 42.8197, longitude: 74.5983 },
  Naryn: { latitude: 41.4287, longitude: 75.9911 },
  "Issyk-Kul": { latitude: 42.4604, longitude: 77.1815 },
  Talas: { latitude: 42.5228, longitude: 72.2427 },
  Batken: { latitude: 40.0626, longitude: 70.8115 },
};

export function getPrayerDate(timezone = "Asia/Bishkek", date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function parsePrayerTime(prayerDate, time) {
  const [hour, minute] = String(time).replace(/\s+/g, "").split(":").map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  return new Date(`${prayerDate}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+06:00`);
}

export async function getCachedPrayerTimes(city, prayerDate) {
  const [cached] = await db
    .select()
    .from(prayerTimesCache)
    .where(
      and(
        eq(prayerTimesCache.city, city),
        eq(prayerTimesCache.prayerDate, prayerDate)
      )
    )
    .limit(1);

  return cached ?? null;
}

export async function fetchPrayerTimes(city, prayerDate) {
  const safeCity = KYRGYZ_CITIES.includes(city) ? city : "Bishkek";
  const [year, month, day] = prayerDate.split("-");
  const dateParam = `${day}-${month}-${year}`;
  const coordinates = KYRGYZ_COORDINATES[safeCity];
  const url = new URL(`https://api.aladhan.com/v1/timings/${dateParam}`);
  url.searchParams.set("latitude", String(coordinates.latitude));
  url.searchParams.set("longitude", String(coordinates.longitude));
  url.searchParams.set("method", "3");
  url.searchParams.set("timezone", "Asia/Bishkek");

  const response = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Prayer times API returned ${response.status}`);
  }

  const payload = await response.json();
  if (payload.code !== 200 || !payload.data?.timings) {
    throw new Error(payload.status || "Prayer times API returned no timings");
  }

  const timings = {
    Fajr: payload.data.timings.Fajr,
    Dhuhr: payload.data.timings.Dhuhr,
    Asr: payload.data.timings.Asr,
    Maghrib: payload.data.timings.Maghrib,
    Isha: payload.data.timings.Isha,
  };

  if (Object.values(timings).some((value) => !value)) {
    throw new Error("Prayer times API response is incomplete");
  }

  await db
    .insert(prayerTimesCache)
    .values({
      city: safeCity,
      prayerDate,
      timings,
      timezone: "Asia/Bishkek",
      method: 3,
    })
    .onConflictDoUpdate({
      target: [prayerTimesCache.city, prayerTimesCache.prayerDate],
      set: {
        timings,
        fetchedAt: new Date(),
      },
    });

  return { city: safeCity, prayerDate, timings };
}

export async function getPrayerTimes(city = "Bishkek", prayerDate) {
  const safeCity = KYRGYZ_CITIES.includes(city) ? city : "Bishkek";
  const date = prayerDate || getPrayerDate();
  const cached = await getCachedPrayerTimes(safeCity, date);
  if (cached) {
    return { city: safeCity, prayerDate: date, timings: cached.timings };
  }
  return fetchPrayerTimes(safeCity, date);
}
