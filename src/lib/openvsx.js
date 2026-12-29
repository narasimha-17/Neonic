/*
 * The Open VSX registry (open-vsx.org), the open marketplace for VS Code style extensions. Searching sends
 * the search words there, and icons load from there. Nothing about your project is sent.
 */
const API = 'https://open-vsx.org/api/-/search';
const safe = (url) => (typeof url === 'string' && url.startsWith('https://open-vsx.org/') ? url : '');

export const PAGE = 100;
export async function searchExtensions(query, category, offset, signal) {
  const params = new URLSearchParams({ query: query.trim(), size: String(PAGE), offset: String(offset), sortBy: query.trim() ? 'relevance' : 'downloadCount', sortOrder: 'desc', ...(category && { category }) });
  const response = await fetch(`${API}?${params}`, { signal });
  if (!response.ok) throw new Error(`Open VSX answered ${response.status}`);
  const data = await response.json();
  const items = (data.extensions || []).map((item) => ({
    id: `${item.namespace}.${item.name}`,
    name: item.displayName || item.name,
    note: item.description || '',
    publisher: item.namespace,
    verified: Boolean(item.verified),
    downloads: item.downloadCount || 0,
    version: item.version,
    icon: safe(item.files?.icon),
    download: safe(item.files?.download),
    page: `https://open-vsx.org/extension/${encodeURIComponent(item.namespace)}/${encodeURIComponent(item.name)}`
  }));
  return { items, total: data.totalSize || items.length };
}

export const shortCount = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));
