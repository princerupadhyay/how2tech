import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { copyFile, unlink } from 'node:fs/promises';

const sitemapBuildDate = new Date();
const sitemapXmlAlias = {
  name: 'sitemap-xml-alias',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      await copyFile(new URL('sitemap-0.xml', dir), new URL('sitemap.xml', dir));
      await Promise.all([
        unlink(new URL('sitemap-index.xml', dir)),
        unlink(new URL('sitemap-0.xml', dir)),
      ]);
    },
  },
};

// Custom domain on GitHub Pages => site is the domain, base stays "/".
export default defineConfig({
  site: 'https://www.how2tech.in',
  base: '/',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      filter(page) {
        const { pathname } = new URL(page);
        return !/^\/page\/\d+\/?$/.test(pathname) && !/^\/category\/[^/]+\/\d+\/?$/.test(pathname);
      },
      serialize(item) {
        const pathname = new URL(item.url).pathname;
        const isHomePage = pathname === '/';
        const isArticlePage = /^\/[^/]+\/?$/.test(pathname) &&
          !['/about/', '/contact/', '/disclaimer/', '/privacy-policy/', '/terms/'].includes(pathname);
        const pageItem = { ...item };

        if (!isHomePage) {
          delete pageItem.changefreq;
        }

        return {
          ...pageItem,
          lastmod: item.lastmod ?? sitemapBuildDate,
          ...(isHomePage && { changefreq: 'daily' }),
          priority: isHomePage ? 1.0 : isArticlePage ? 0.8 : pathname.startsWith('/category/') ? 0.7 : 0.5,
        };
      },
    }),
    sitemapXmlAlias,
  ],
  markdown: { shikiConfig: { theme: 'github-dark' } },
});
