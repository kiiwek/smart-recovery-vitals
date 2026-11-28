export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · smart.recovery` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · smart.recovery` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
