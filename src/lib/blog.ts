import { getPosts, SHOW_DRAFTS } from "@/lib/content";

/** Artículos por página en /blog/. */
export const POSTS_PER_PAGE = 9;

/** Páginas del índice del blog. Los borradores solo aparecen en desarrollo y en los previews. */
export async function getBlogPages() {
  const posts = await getPosts({ includeDrafts: SHOW_DRAFTS });
  const published = posts.filter((p) => !p.data.draft);
  const total = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  return Array.from({ length: total }, (_, i) => ({
    current: i + 1,
    total,
    posts: posts.slice(i * POSTS_PER_PAGE, (i + 1) * POSTS_PER_PAGE),
    empty: published.length === 0,
  }));
}
