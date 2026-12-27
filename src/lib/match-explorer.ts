import { verifiedMatches, matchSource, type VerifiedMatch } from '../data/verified-matches';
export type Outcome = 'all' | 'win' | 'loss';
export const matchWon = (match: VerifiedMatch) => match.shushScore > match.opponentScore;
const normalizeSearch = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
export function filterMatches(matches: VerifiedMatch[], outcome: Outcome, map: string, query = '') {
  const needle = normalizeSearch(query);
  return matches.filter(match => (outcome === 'all' || matchWon(match) === (outcome === 'win')) && (map === 'all' || match.map === map) && normalizeSearch(match.opponent).includes(needle));
}
export function mapPerformance(matches: VerifiedMatch[]) {
  return [...new Set(matches.map(match => match.map))].map(map => {
    const played = matches.filter(match => match.map === map);
    const wins = played.filter(matchWon).length;
    return { map, played: played.length, wins, losses: played.length - wins, rate: Math.round(wins / played.length * 100) };
  });
}

// A review date applies to an individual result. Only the oldest check
// guarantees that every result was reviewed on or after that date.
export function summarizeArchive(records: VerifiedMatch[]) {
  const matches = [...records].sort((a, b) => b.date.localeCompare(a.date));
  const first = matches[matches.length - 1]?.date;
  const last = matches[0]?.date;
  const checks = matches.map(match => match.verifiedAt).sort();
  const month = (date: string) => new Date(date).toLocaleString('pt-PT', {month:'long', timeZone:'UTC'});
  let period = '';
  if (first && last) {
    period = month(last) + ' ' + last.slice(0, 4);
    if (first.slice(0, 7) !== last.slice(0, 7)) {
      const startYear = first.slice(0, 4) === last.slice(0, 4) ? '' : ' ' + first.slice(0, 4);
      period = month(first) + startYear + '–' + period;
    }
  }
  return { matches, period, checked: checks[0], latest: checks[checks.length - 1], wins: matches.filter(matchWon).length, source: matchSource };
}

export const archiveSummary = summarizeArchive(verifiedMatches);
