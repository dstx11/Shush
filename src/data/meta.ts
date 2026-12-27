import routes from './routes.json' with { type: 'json' };
import { players } from './players';

export type RouteMetadata = { title: string; description: string; image: string };
export const siteUrl = 'https://shush.pt';
export const routeMetadata: Record<string, RouteMetadata> = routes;
export const defaultMetadata = routes['/'];
export const rosterPath = '/esports/valorant/roster';

// These are shareable views of the roster, not additional menu destinations.
export const profileMetadata: Record<string, RouteMetadata & { player: string }> = Object.fromEntries(
  players.map(({ id, displayName, number, roles }) => [rosterPath + '/' + id, {
    player: id,
    title: `${displayName} · #${number} — SHUSH`,
    description: `Conhece ${displayName}, camisola ${number} da SHUSH em VALORANT. Funções em jogo: ${roles.join(' e ')}.`,
    image: `/social/player-${id}.jpg`,
  }]),
);
