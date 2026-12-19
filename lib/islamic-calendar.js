export function bishkekIsoDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bishkek",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addCalendarDays(isoDate, days) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

export async function getIslamicCalendar() {
  const today = bishkekIsoDate();
  const [year, month, day] = today.split("-");
  const gregorianParam = `${day}-${month}-${year}`;
  const currentResponse = await fetch(
    `https://api.aladhan.com/v1/gToH/${gregorianParam}`,
    { next: { revalidate: 86400 }, headers: { Accept: "application/json" } }
  );

  if (!currentResponse.ok) {
    throw new Error(`Islamic calendar API returned ${currentResponse.status}`);
  }

  const currentPayload = await currentResponse.json();
  const hijri = currentPayload?.data?.hijri;
  if (!hijri?.year || !hijri?.month?.number) {
    throw new Error("Islamic calendar API returned incomplete Hijri data.");
  }

  const targetHijriYear =
    Number(hijri.month.number) <= 9
      ? Number(hijri.year)
      : Number(hijri.year) + 1;

  const ramadanResponse = await fetch(
    `https://api.aladhan.com/v1/hToG/1-9-${targetHijriYear}`,
    { next: { revalidate: 86400 }, headers: { Accept: "application/json" } }
  );
  if (!ramadanResponse.ok) {
    throw new Error(`Ramadan calendar API returned ${ramadanResponse.status}`);
  }

  const ramadanPayload = await ramadanResponse.json();
  const gregorian = ramadanPayload?.data?.gregorian;
  if (!gregorian?.date) {
    throw new Error("Ramadan calendar API returned incomplete dates.");
  }

  const [ramadanDay, ramadanMonth, ramadanYear] =
    gregorian.date.split("-").map(Number);
  const ramadanStart = [
    ramadanYear,
    String(ramadanMonth).padStart(2, "0"),
    String(ramadanDay).padStart(2, "0"),
  ].join("-");

  const days = Array.from({ length: 30 }, (_, index) => ({
    hijriDay: index + 1,
    isoDate: addCalendarDays(ramadanStart, index),
  }));

  return {
    today,
    hijriDate: `${hijri.day} ${hijri.month.en} ${hijri.year} AH`,
    ramadanHijriYear: targetHijriYear,
    ramadanStart,
    days,
  };
}
