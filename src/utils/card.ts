import { createHash } from "node:crypto";
import type { CollectionEntry } from "astro:content";
import { getCategoryBySlug } from "./categories";
import { toISODate } from "./date";

export function cardData({ data }: CollectionEntry<"posts">) {
  return {
    title: data.title,
    category: getCategoryBySlug(data.category)?.name,
    date: toISODate(data.date).slice(0, 10),
  };
}

export function cardId(post: CollectionEntry<"posts">) {
  const hash = createHash("sha256")
    .update(JSON.stringify(cardData(post)))
    .digest("hex")
    .slice(0, 10);
  return post.id + "-" + hash;
}
