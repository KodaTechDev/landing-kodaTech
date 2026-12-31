/**
 * Feed RSS del blog: /blog/rss.xml
 * Solo artículos publicados (nunca borradores) y sin los marcados como noindex.
 */
import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { getEntry } from "astro:content";
import { SITE } from "@/data/site";
import { getPosts, urls } from "@/lib/content";

export const GET: APIRoute = async ({ site }) => {
  const posts = (await getPosts()).filter((p) => !p.data.noindex);

  const items = await Promise.all(
    posts.map(async (post) => {
      const author = await getEntry(post.data.author);
      return {
        title: post.data.title,
        description: post.data.description,
        link: urls.post(post.id),
        pubDate: post.data.pubDate,
        categories: [post.data.category, post.data.keyword],
        author: author ? `${SITE.email} (${author.data.name})` : undefined,
      };
    }),
  );

  return rss({
    title: `Blog de ${SITE.name}`,
    description: "Software a medida, automatización de procesos, WhatsApp y agentes de IA para empresas.",
    site: site ?? SITE.url,
    items,
    customData: `<language>es</language>`,
    trailingSlash: true,
  });
};
