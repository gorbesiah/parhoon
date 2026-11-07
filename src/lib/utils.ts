export function getTagLabel(tag: string) {
  const tags: Record<string, string> = {
    interview: "تجربه مصاحبه",
    work: "تجربه کاری",
    rumor: "شنیده‌ها",
    other: "سایر",
  };
  return tags[tag] || tag;
}

export function formatDate(date: Date | string | null) {
  if (!date) return null;
  return new Date(date).toLocaleDateString("fa-IR");
}