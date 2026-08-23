import rss from '@astrojs/rss';
import { getInsightPages } from '../lib/site-pages';
import { editorialArticles } from '../lib/editorial';

export async function GET(context: { site: URL }) {
  const legacyItems = getInsightPages().map((page) => ({
    title: page.title,
    description: page.description,
    link: page.route
  }));
  const items = [
    ...editorialArticles.map((article) => ({
      title: article.title,
      description: article.thesis,
      link: article.route
    })),
    ...legacyItems
  ];

  return rss({
    title: 'Ravonics Insights',
    description:
      'Technical perspectives on federal AI, autonomy, cryptography, cloud, and systems engineering.',
    site: context.site ?? 'https://ravonics.com',
    items,
    customData: '<language>en-us</language>'
  });
}
