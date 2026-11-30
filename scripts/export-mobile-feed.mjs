import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const supportedSources = {
  'llm-usage-openrouter': {
    name: /^OpenRouter Rankings$/,
    url: 'https://openrouter.ai/rankings',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  'ai-agent-frameworks': {
    name: /^Stack Overflow Developer Survey 2025$/,
    url: 'https://survey.stackoverflow.co/2025/ai',
    license: 'Open Database License 1.0 / Database Contents License 1.0',
    licenseUrl: 'https://github.com/StackExchange/Survey#license-and-data-attribution',
  },
  'ai-agent-search': {
    name: /^GitHub 官方仓库核验$/,
    url: 'https://github.com/search?q=topic%3Aai-agents&type=repositories',
  },
  'github-star-total': {
    name: /^GitHub 官方搜索排序$/,
    url: 'https://github.com/search?q=stars%3A%3E100000&type=repositories&s=stars&o=desc',
  },
};

function safeUrl(value) {
  return typeof value === 'string' && value.startsWith('https://') ? value : undefined;
}

export function mobileRankingsDataset(data) {
  const boards = data.boards.flatMap(board => {
    const source = supportedSources[board.slug];
    const latest = board.snapshots.find(s => s.date === board.latestDate);
    if (!latest) return [];
    const canShow = source?.name.test(latest.sourceName);
    const officialUrl = canShow ? source.url : latest.sourceUrls.map(safeUrl).find(Boolean);
    if (!officialUrl) return [];
    const snapshots = canShow ? board.snapshots
      .filter(s => source.name.test(s.sourceName))
      .map(s => ({
        date: s.date,
        periodLabel: s.periodLabel,
        sourceName: s.sourceName,
        sourceUrls: [source.url],
        metricLabel: s.metricLabel,
        metricUnit: s.metricUnit,
        methodology: s.methodology,
        license: source.license,
        licenseUrl: source.licenseUrl,
        items: s.items.map(item => ({
          id: item.id, rank: item.rank, name: item.name, displayName: item.displayName,
          provider: item.provider, repo: item.repo, language: item.language,
          scoreDisplay: item.scoreDisplay, officialUrl: safeUrl(item.officialUrl),
          logoUrl: item.logoUrl, rankDelta: item.rankDelta, isNew: item.isNew,
        })),
      })) : [];
    return [{
      slug: board.slug,
      domain: board.domain,
      title: board.title,
      shortTitle: board.shortTitle,
      latestDate: board.latestDate,
      featured: board.featured,
      sourceName: latest.sourceName,
      officialUrl,
      snapshots,
    }];
  });
  return {
    meta: { schemaVersion: 2, updatedAt: data.meta.updatedAt, generatedAt: data.meta.generatedAt },
    domains: data.domains.map(({ id, name, description }) => ({ id, name, description })),
    boards,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const input = process.argv[2] ?? 'docs/data/rankings.json';
  const output = process.argv[3] ?? 'docs/data/mobile-rankings.json';
  writeFileSync(output, JSON.stringify(mobileRankingsDataset(JSON.parse(readFileSync(input, 'utf8')))) + '\n');
}
