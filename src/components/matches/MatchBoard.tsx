import { useState } from 'react';
import { verifiedMatchHref } from '../../data/verified-matches';
import { formatDate } from '../../lib/premier';
import { AppLink } from '../ui/AppLink';
import { archiveSummary } from '../../lib/match-explorer';
import './match-board.css';

const { matches } = archiveSummary;

function Flaps({ score, previous }: { score: number; previous: number }) {
  const digits = String(score).padStart(2, '0');
  const before = String(previous).padStart(2, '0');
  return <span className="flap-pair">{Array.from(digits, (digit, index) =>
    <span className="flap" key={index}>
      {digit}
      {digit !== before[index] && <span key={before[index] + digit} className="flap-leaf">{before[index]}</span>}
    </span>
  )}</span>;
}

export function MatchBoard() {
  const [{ index, previous }, select] = useState({ index: 0, previous: 0 });
  const match = matches[index];
  if (!match) return null;
  const before = matches[previous];
  function step(direction: number) {
    select(current => ({
      previous: current.index,
      index: (current.index + direction + matches.length) % matches.length,
    }));
  }
  return <div className="match-board">
    <AppLink className="match-front-page" href={verifiedMatchHref(match)}>
      <span>{index === 0 ? 'Última nesta amostra' : 'Partida do arquivo'} <time dateTime={match.date}>{formatDate(match.date)}</time></span>
      <strong className="flap-score" aria-hidden="true">
        <Flaps score={match.shushScore} previous={before.shushScore} /><i>:</i>
        <Flaps score={match.opponentScore} previous={before.opponentScore} />
      </strong>
      <b>SHUSH <i>vs</i> {match.opponent}</b>
      <span className="sr-only">{match.shushScore} a {match.opponentScore}.</span>
      <span>{match.map} <span aria-hidden="true">↗</span></span>
    </AppLink>
    <div className="board-controls">
      <button type="button" aria-label="Partida anterior no marcador" onClick={() => step(-1)}>‹</button>
      <span>{index + 1} / {matches.length}</span>
      <button type="button" aria-label="Partida seguinte no marcador" onClick={() => step(1)}>›</button>
    </div>
    <span className="sr-only" role="status">{`SHUSH ${match.shushScore}, ${match.opponent} ${match.opponentScore}, ${match.map}.`}</span>
  </div>;
}
