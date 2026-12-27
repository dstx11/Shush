import { archiveSummary } from '../../lib/match-explorer';
import { verifiedMatchHref } from '../../data/verified-matches';
import { formatDate } from '../../lib/premier';
import { SignatureInk } from '../ui/SignatureIntro';
import { SceneLight } from '../motion/SceneLight';
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useQuietMotion } from '../../hooks/useQuietMotion';
import { AppLink } from '../ui/AppLink';
import { Button } from '../ui/Button';
import { ArrowIcon } from '../ui/ArrowIcon';
import { getHomePlayers } from '../../lib/home-selection';
import { PlayerPortrait } from '../ui/PlayerPortrait';
import { useSeason } from '../../seasonal/SeasonProvider';
import '../../styles/luxury-home.css';

/** The first frame is complete without an entrance animation or a canvas. */
export function CoreHero() {
  const { id, theme } = useSeason();
  const match = archiveSummary.matches[0];
  const featured = getHomePlayers();
  const [active, setActive] = useState(1);
  const cover = featured[active];
  const quiet = useQuietMotion();
  const light = useRef<HTMLSpanElement>(null);
  const release = useRef(0);
  function illuminate(event: PointerEvent) {
    const line = light.current;
    if (!line || !event.isPrimary || (event.target as Element).closest('a')) return;
    line.style.translate = `${event.clientX * .24}px ${event.clientY * .1}px`;
    line.classList.add('lit');
    clearTimeout(release.current);
    release.current = window.setTimeout(() => line.classList.remove('lit'), 155);
  }
  return <section id="top" className="lux-hero" aria-labelledby="hero-title">
    <div className="campaign-stage" onPointerMove={illuminate} onPointerDown={illuminate}>
      <SceneLight material="silk" />
      <div className="campaign-masthead" aria-hidden="true">SHUSH</div>
      {!quiet && <span ref={light} className="silence-line" aria-hidden="true" />}
      <div className="campaign-sitter" key={cover.id} style={{ '--silhouette': `url("/assets/campaign/${cover.id}-mask.svg")` } as CSSProperties} aria-hidden="true">
        <PlayerPortrait player={cover} eager decorative sizes="(max-width: 767px) min(132vw, clamp(min(130.5vw, 522px), 65.7svh, 641px)), (max-height: 600px) min(72vw, 440px), min(72vw, clamp(550px, 73svh, 800px))" />
      </div>
      <div className="campaign-caption shell">
        <div className="campaign-title">
          <p className="section-kicker">VALORANT / PORTUGAL</p>
          <h1 id="hero-title">{id === 'base' ? <>Sem barulho.<br /><em>Só rounds.</em></> : <>{theme.title[0]}<br /><em>{theme.title[1]}</em></>}</h1>
          {id !== 'base' && <p className="campaign-lead">{theme.lead}</p>}
          <div className="cover-links">
            <Button href={`/esports/valorant/roster?player=${cover.id}`}>Perfil de {cover.displayName}</Button>
            <AppLink className="team-link" href="/esports/valorant/roster">Ver os sete</AppLink>
          </div>
        </div>
        <div className="campaign-byline">
          <AppLink href={`/esports/valorant/roster?player=${cover.id}`} className="campaign-credit" aria-label={`Abrir perfil de ${cover.displayName}`}>
          <span>CAMISOLA {cover.number}</span><strong>{cover.displayName} <ArrowIcon /></strong>
          <small>{cover.roles.join(' / ')}</small>
          </AppLink>
        </div>
      </div>
    </div>
    <div className="campaign-index shell">
      <a className="campaign-discover" href="#discover">Dentro da SHUSH <span aria-hidden="true">↓</span></a>
      <nav className="campaign-frames" data-home-roster aria-label="Jogadores em destaque">
        {featured.map((player,index) => <AppLink className="campaign-frame" key={player.id} data-home-player data-player={player.id} data-featured={active === index}
          href={`/esports/valorant/roster?player=${player.id}`} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)}
          aria-label={`Conhecer ${player.displayName}`}>
          <PlayerPortrait player={player} decorative thumbnail sizes="64px" />
          <span><small>#{player.number}</small><strong>{player.displayName}</strong></span><ArrowIcon />
        </AppLink>)}
      </nav>
    </div>
    <div className="campaign-archive shell">
      {match && <AppLink href={verifiedMatchHref(match)}>
        <span>Último registo · <time dateTime={match.date}>{formatDate(match.date)}</time></span>
        SHUSH {match.shushScore} – {match.opponentScore} {match.opponent}
      </AppLink>}
      <a className="replay-signature" href="/?intro=1"><SignatureInk id="cover-ink" />Rever apresentação</a>
    </div>
  </section>;
}
