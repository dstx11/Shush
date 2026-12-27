import { isQuietMotion } from '../../hooks/useQuietMotion';
import { useState, useRef, useEffect, type CSSProperties } from 'react';
import '../../styles/luxury-discovery.css';
import { ArrowIcon } from '../ui/ArrowIcon';
import { AppLink } from '../ui/AppLink';
import { ChannelPortrait } from '../ui/ChannelPortrait';
import { PlayerPortrait } from '../ui/PlayerPortrait';
import { creators, players } from '../../data/players';
import { verifiedMatchHref } from '../../data/verified-matches';
import { formatDate } from '../../lib/premier';
import { archiveSummary } from '../../lib/match-explorer';
const { matches, period, latest } = archiveSummary;

const rosterRoles = [...new Set(players.flatMap(player => player.roles))].sort((a, b) => a.localeCompare(b, 'pt'));

function TeamSheet() {
  const [role, setRole] = useState('');
  const lineup = role ? players.filter(player => player.roles.includes(role)) : players;

  const strip = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState(false);
  useEffect(() => {
    const node = strip.current;
    if (!node) return;
    const measure = () => setCanScroll(node.scrollWidth > node.clientWidth + 2);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [role]);

  function step(direction: number) {
    const node = strip.current;
    if (!node) return;
    const origin = node.firstElementChild as HTMLElement | null;
    if (!origin) return;
    const cards = Array.from(node.children, item => (item as HTMLElement).offsetLeft - origin.offsetLeft);
    const current = node.scrollLeft;
    const end = node.scrollWidth - node.clientWidth;
    const target = direction > 0
      ? current >= end - 2 ? 0 : cards.find(left => left > current + 2) ?? end
      : current <= 2 ? end : cards.reverse().find(left => left < current - 2) ?? 0;
    node.scrollTo({ left: target, behavior: isQuietMotion() ? 'instant' : 'smooth' });
  }

  return (
    <section id="plantel" className="lux-roster-gallery" aria-labelledby="discover-title">
      <header className="lux-roster-heading">
        <div>
          <span className="sheet-edition">SHUSH / VALORANT</span>
          <h2 id="discover-title">O <i>plantel.</i></h2>
        </div>
        <label className="sheet-filter">
          Filtrar por função
          <select value={role} onChange={event => setRole(event.target.value)}>
            <option value="">Todas as funções</option>
            {rosterRoles.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
      </header>
      <div className="sheet-lens">
      <div key={role} ref={strip} className="lux-lineup" id="lineup-strip">
        {lineup.map(player => (
          <AppLink key={player.id} href={`/esports/valorant/roster?player=${player.id}`}
            aria-label={`Conhecer ${player.displayName}, número ${player.number}, ${player.roles.join(' e ')}`}>
            <span className="sheet-portrait" style={{ '--cutout': `url("/assets/campaign/${player.id}-mask.svg")` } as CSSProperties}>
              <PlayerPortrait player={player} decorative sizes="(max-width: 700px) 52vw, 240px" />
            </span>
            <span className="sheet-number" aria-hidden="true">#{player.number}</span>
            <strong>{player.displayName}</strong>
            <small>{role || player.roles[0]}</small>
          </AppLink>
        ))}
      </div>
      </div>
      <footer className="sheet-footer">
        {canScroll && <div className="sheet-paging" role="group" aria-label="Percorrer o plantel">
          <button type="button" aria-controls="lineup-strip" aria-label="Jogador anterior" onClick={() => step(-1)}>‹</button>
          <button type="button" aria-controls="lineup-strip" aria-label="Jogador seguinte" onClick={() => step(1)}>›</button>
        </div>}
        <span role="status">{role ? `${lineup.length} de ${players.length} jogadores` : `${players.length} jogadores`}</span>
        <a href="/silencio/">Criar um cartaz <ArrowIcon /></a>
        <AppLink href="/esports/valorant/roster">Explorar o plantel <ArrowIcon /></AppLink>
      </footer>
    </section>
  );
}

export function HomeHub() {
  return <div className="lux-discover shell" id="discover">
    <nav className="discovery-nav" aria-label="Nesta página"><a href="#arquivo">Partidas</a><a href="#plantel">Plantel</a><a href="#canais">Canais</a></nav>
    <section id="arquivo" className="lux-records" aria-labelledby="lux-records-title"><div className="lux-chapter">Premier / Arquivo</div><div className="lux-ledger">
      <div className="lux-ledger-intro"><span className="section-kicker">Premier / {period || 'Sem registos'}</span><h2 id="lux-records-title">Arquivo<br />Premier.</h2><p>{latest ? `Tracker.gg · última verificação a ${formatDate(latest)}.` : 'Ainda não há partidas verificadas.'}</p><AppLink className="editorial-link" href="/esports/valorant/premier#verified-results">Ver todas as partidas <ArrowIcon /></AppLink></div>
      <div className="lux-ledger-list">{matches.slice(0,3).map(match => <AppLink key={match.id} className="lux-score" href={verifiedMatchHref(match)} aria-label={`SHUSH ${match.shushScore}, ${match.opponent} ${match.opponentScore}; ${formatDate(match.date)}`}><span className="lux-score-meta"><time dateTime={match.date}>{formatDate(match.date)}</time><span>{match.map}</span></span><span className="lux-score-teams"><strong>SHUSH <span>vs {match.opponent}</span></strong><b>{match.shushScore}<small>:</small>{match.opponentScore}</b></span></AppLink>)}</div></div>
    </section>
    <TeamSheet />
    <section id="canais" className="lux-people" aria-labelledby="home-creators-title">
      <header className="channels-heading">
        <h2 id="home-creators-title">Do outro lado <em>do microfone.</em></h2>
        <AppLink className="editorial-link" href="/content">Conhecer os canais <ArrowIcon /></AppLink>
      </header>
      <div className="lux-creator-links">
        {creators.map(player => {
          const platform = player.creatorType === 'twitch' ? 'Twitch' : 'YouTube';
          return (
            <AppLink key={player.id} data-channel={player.creatorType} href={player.creatorUrl!}
              target="_blank" aria-label={`${platform} de ${player.displayName}, ${player.creatorHandle}`}>
              <span className="channel-caption">
                <small>{platform}</small>
                <strong>{player.displayName}</strong>
                <span>{player.creatorHandle} <ArrowIcon /></span>
              </span>
              <ChannelPortrait player={player} sizes="(max-width: 700px) 46vw, 25vw" />
            </AppLink>
          );
        })}
      </div>
    </section>
    <div className="lux-closing"><AppLink href="/company"><span className="section-kicker">Sobre a SHUSH</span><strong>Começámos com<br />uma piada.</strong><span>Ler a nossa história <ArrowIcon /></span></AppLink></div>
  </div>;
}
