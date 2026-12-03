// Frontend-only matching over records already returned by authorized APIs.
// No provider, database, role or network dependency.
const normalize = value => typeof value === 'string'
  ? value.normalize('NFKC').toLowerCase()
  : typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
export function matchesText(query, values = []) {
  const terms = normalize(query).trim().split(/\s+/u).filter(Boolean);
  const text = (Array.isArray(values) ? values : []).map(normalize).join(' ');
  return terms.every(term => text.includes(term));
}
