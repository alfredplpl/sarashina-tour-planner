const endpoint = 'https://api.search.brave.com/res/v1/llm/context';

export async function searchTravel(trip, queries) {
  const braveTerms = cleanQuery(queries?.braveTerms) || ['観光 公式 営業時間 アクセス', ...trip.interests].join(' ');
  const wikipediaTitle = cleanQuery(queries?.wikipediaTitle) || trip.destination;
  const braveQuery = braveTerms.includes(trip.destination) ? braveTerms : trip.destination + ' ' + braveTerms;
  const [brave, wikipedia] = await Promise.all([
    searchBrave(braveQuery),
    searchWikipedia(wikipediaTitle),
  ]);
  const sources = [...new Map([...brave.sources, ...wikipedia.sources].map(source => [source.url, source])).values()];
  const unavailable = [brave, wikipedia].some(result => result.status === 'unavailable');
  return { status: sources.length ? 'used' : unavailable ? 'unavailable' : 'empty', sources };
}

function cleanQuery(query) {
  const text = query?.trim();
  if (!text || text.length > 100 || !/^[\p{L}\p{N}\p{M}\p{Zs}・ー々ヶ（()）.\-]+$/u.test(text)) return '';
  return text.replace(/\s+/g, ' ');
}

async function searchBrave(query) {
  const key = process.env.BRAVE_SEARCH_API_KEY?.trim();
  if (!key) return { status: 'disabled', sources: [] };

  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    q: query,
    country: 'JP',
    search_lang: 'ja',
    maximum_number_of_urls: '6',
    maximum_number_of_tokens: '3000',
    safesearch: 'strict',
    operators: 'false',
  });

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'X-Subscription-Token': key },
      signal: AbortSignal.timeout(7000),
      redirect: 'error',
    });
    if (!response.ok) {
      await response.body?.cancel();
      console.warn('Brave Search returned HTTP', response.status);
      return { status: 'unavailable', sources: [] };
    }

    const result = await response.json();
    const entries = result?.grounding?.generic;
    if (!Array.isArray(entries)) return { status: 'empty', sources: [] };
    const sources = new Map();
    for (const entry of entries) {
      if (typeof entry?.url !== 'string' || !URL.canParse(entry.url)) continue;
      const page = new URL(entry.url);
      if (!['https:', 'http:'].includes(page.protocol) || page.username || page.password) continue;
      const excerpts = Array.isArray(entry.snippets)
        ? entry.snippets.filter(value => typeof value === 'string' && value.trim()).join('\n').slice(0, 1500)
        : '';
      if (!excerpts || sources.has(page.href)) continue;
      const title = typeof entry.title === 'string' ? entry.title.trim().slice(0, 160) : '';
      sources.set(page.href, { title: title || page.hostname, url: page.href, excerpts });
      if (sources.size === 6) break;
    }
    return { status: sources.size ? 'used' : 'empty', sources: [...sources.values()] };
  } catch (error) {
    console.warn('Brave Search request failed:', error.cause?.code ?? error.name);
    return { status: 'unavailable', sources: [] };
  }
}

async function searchWikipedia(destination) {
  const url = new URL('https://ja.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: destination,
    gsrnamespace: '0',
    gsrlimit: '5',
    prop: 'extracts|info|pageprops',
    inprop: 'url',
    ppprop: 'disambiguation',
    exintro: '1',
    explaintext: '1',
    exchars: '700',
    exlimit: '5',
    format: 'json',
    formatversion: '2',
  });

  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SarashinaTourPlanner/1.0 (https://github.com/alfredplpl/sarashina-tour-planner)',
      },
      signal: AbortSignal.timeout(7000),
      redirect: 'error',
    });
    if (!response.ok) {
      await response.body?.cancel();
      console.warn('Wikipedia returned HTTP', response.status);
      return { status: 'unavailable', sources: [] };
    }

    const result = await response.json();
    if (result.error) {
      console.warn('Wikipedia returned an API error');
      return { status: 'unavailable', sources: [] };
    }
    const pages = result.query?.pages;
    if (!Array.isArray(pages)) return { status: 'empty', sources: [] };
    const sources = [];
    for (const page of pages.sort((first, second) => first.index - second.index)) {
      if (Object.hasOwn(page.pageprops ?? {}, 'disambiguation') ||
          typeof page.extract !== 'string' || !page.extract.trim() ||
          typeof page.title !== 'string' || !page.title.trim() ||
          typeof page.fullurl !== 'string' || !page.fullurl.startsWith('https://ja.wikipedia.org/wiki/')) continue;
      sources.push({ title: page.title + '｜Wikipedia', url: page.fullurl, excerpts: page.extract.trim() });
      if (sources.length === 2) break;
    }
    return { status: sources.length ? 'used' : 'empty', sources };
  } catch (error) {
    console.warn('Wikipedia request failed:', error.cause?.code ?? error.name);
    return { status: 'unavailable', sources: [] };
  }
}
