// Only season data publicly committed by league maintainers can reach the scoreboard.
export default async function season(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  const source = new URL('https://raw.githubusercontent.com/ewgftju/iskercup/main/data/season.json');
  // GitHub's raw cache otherwise retains the same URL for several minutes.
  source.searchParams.set('window', String(Math.floor(Date.now() / 30000)));
  try {
    const upstream = await fetch(source, { signal: AbortSignal.timeout(4200) });
    if (!upstream.ok) throw Error('Upstream unavailable');
    const data = await upstream.json();
    if (!Array.isArray(data.teams) || !Array.isArray(data.matches) || !data.draw)
      throw Error('Invalid season');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=20, stale-while-revalidate=10');
    return req.method === 'HEAD' ? res.status(200).end() : res.status(200).json(data);
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'Official updates are temporarily unavailable' });
  }
}
