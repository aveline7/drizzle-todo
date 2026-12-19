export async function fetchSurahs() {
  const response = await fetch(
    "https://api.quran.com/api/v4/chapters?language=en",
    { next: { revalidate: 86400 }, headers: { Accept: "application/json" } }
  );

  if (!response.ok) {
    throw new Error(`Quran API returned ${response.status}`);
  }

  const payload = await response.json();
  const chapters = payload.chapters;
  if (!Array.isArray(chapters) || chapters.length !== 114) {
    throw new Error("Quran API did not return all 114 Surahs.");
  }

  return chapters.map((chapter) => ({
    number: chapter.id,
    name: chapter.name_simple,
    arabicName: chapter.name_arabic,
    versesCount: chapter.verses_count,
    revelationPlace: chapter.revelation_place,
  }));
}
