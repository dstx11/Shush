import '../styles/premier.css';
import { lazy, Suspense, useState, useRef, useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { MatchBoard } from '../components/matches/MatchBoard';
import { archiveSummary } from '../lib/match-explorer';
import { VerifiedMatches } from '../components/matches/VerifiedMatches';
import { formatDate } from '../lib/premier';

const { matches, wins, period, checked, latest, source } = archiveSummary;
const verification = checked
  ? checked === latest ? formatDate(checked) : `${formatDate(checked)} a ${formatDate(latest)}`
  : 'sem registos';
const SeasonArchive = lazy(() => import('../components/matches/SeasonArchive'));

export function PremierPage({ staticArchive }: { staticArchive?: ReactNode } = {}) {
  const { hash } = useLocation();
  const linked = ['#archive', '#calendar', '#results'].includes(hash);
  const [visited, setVisited] = useState(linked);
  const archive = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (linked && archive.current) {
      archive.current.open = true;
      setVisited(true);
    }
  }, [linked, hash]);
  return (
    <div className="match-page">
      <section className="shell match-opening" aria-labelledby="premier-title">
        <div className="premier-cover">
          <div className="match-heading"><span className="section-kicker">VALORANT / ARQUIVO COMPETITIVO</span><h1 id="premier-title">Premier.</h1>
            <p className="match-provenance">Tracker.gg · {period || 'Sem partidas verificadas'}<br />Verificação manual · {verification}</p>
            <div className="action-row"><a href="#verified-results" className="editorial-link">Ver partidas ↓</a><Button href={source} target="_blank" rel="noopener noreferrer" variant="secondary">Tracker da equipa</Button></div>
          </div>
          <MatchBoard />
        </div>
        <dl className="match-record-summary" aria-label="Resumo das partidas verificadas">
          <div><dt>Partidas documentadas</dt><dd>{matches.length}</dd></div>
          <div><dt>Vitórias / derrotas</dt><dd>{wins} <span>/ {matches.length - wins}</span></dd></div>
          <div><dt>Próxima partida</dt><dd><span className="matchday-empty">Ainda sem data confirmada</span></dd></div>
        </dl>
        <nav className="match-section-nav" aria-label="Explorar o Match Center">
          <a className="editorial-link" href="#verified-results">Partidas verificadas</a>
          {matches.length > 0 && <a className="editorial-link" href="#maps-title">Mapa a mapa</a>}
          <a className="editorial-link" href="#archive" onClick={()=>{if (archive.current) archive.current.open = true;}}>Arquivo interno</a>
        </nav>
        <section id="verified-results" aria-labelledby="verified-title">
          <div className="section-index"><h2 id="verified-title">Partidas registadas</h2><span className="mono">Arquivo Tracker.gg · {period || 'sem registos'}</span></div>
          {matches.length > 0 ? <VerifiedMatches /> : <p>Ainda não há partidas verificadas.</p>}
        </section>
      </section>
      <details ref={archive} onToggle={event => { if (event.currentTarget.open) setVisited(true); }} id="archive" className="shell legacy-archive"><summary>Arquivo interno <span>Calendário e resultados</span><span aria-hidden="true">+</span></summary><p className="body-copy">Calendário e registos anteriores da equipa. Não foi confirmada a correspondência com as partidas do Tracker.gg apresentadas acima.</p>
      {staticArchive ?? (visited && <Suspense fallback={<p role="status">A abrir o calendário…</p>}><SeasonArchive /></Suspense>)}
      </details>
    </div>
  );
}
