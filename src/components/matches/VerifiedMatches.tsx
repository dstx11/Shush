import { ArrowIcon } from '../ui/ArrowIcon';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { copyText } from '../../lib/browser-transfer';
import { CopyIcon } from '../ui/CopyIcon';
import { verifiedMatchHref } from '../../data/verified-matches';
import { formatDate } from '../../lib/premier';
import { archiveSummary, filterMatches, mapPerformance } from '../../lib/match-explorer';
import { StudioAction } from '../studio/StudioAction';

const { matches: verifiedMatches } = archiveSummary;
const maps = [...new Set(verifiedMatches.map(match => match.map))];
const performanceByMap = mapPerformance(verifiedMatches);

function positionMatchLight(event: React.PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  card.style.setProperty('--light-x', `${event.clientX - bounds.left}px`);
  card.style.setProperty('--light-y', `${event.clientY - bounds.top}px`);
}

export function VerifiedMatches() {
  const {hash}=useLocation();
  const selected=verifiedMatches.find(match=>`#match-${match.id}`===hash)?.id;
  return <MatchExplorer key={selected} selected={selected}/>;
}

function MatchExplorer({selected}:{selected?:string}) {
  const allControl=useRef<HTMLButtonElement>(null);
  // The static document is already interactive before React replaces its DOM.
  // Carry disclosures opened by the visitor across that first commit.
  const [initiallyOpen] = useState(() => {
    if (typeof document === 'undefined' || !document.getElementById('shush-boot-stage')) return [];
    return Array.from(document.querySelectorAll('.verified-match:has(.match-detail[open])'), card => card.id);
  });
  useLayoutEffect(() => {
    for (const id of initiallyOpen) {
      const details = document.getElementById(id)?.querySelector('details');
      if (details) details.open = true;
    }
  }, [initiallyOpen]);

  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const result = params.get('result');
  const outcome = result === 'win' || result === 'loss' ? result : 'all';
  const map = maps.find(value => value === params.get('map')) ?? 'all';
  const order = params.get('order') === 'oldest' ? 'oldest' : 'newest';
  const [query, setQuery] = useState(() => params.get('q')?.slice(0, 80) ?? '');
  const matches = filterMatches(verifiedMatches, outcome, map, query);
  if (order === 'oldest') matches.sort((a, b) => a.date.localeCompare(b.date));

  const filters = new URLSearchParams();
  if (outcome !== 'all') filters.set('result', outcome);
  if (map !== 'all') filters.set('map', map);
  if (order !== 'newest') filters.set('order', order);
  // Free text stays local until a visitor explicitly copies this search.
  function change(name?: string, value?: string) {
    for (const key of ['result', 'map', 'order', 'q']) params.delete(key);
    if (name && value) {
      filters.forEach((v, k) => params.set(k, v));
      if (value === 'all' || value === 'newest') params.delete(name);
      else params.set(name, value);
    }
    void navigate({search: params.toString(), hash}, {replace: true, preventScrollReset: true});
  }
  function clearFilters() {
    setQuery('');
    change();
    requestAnimationFrame(() => allControl.current?.focus({preventScroll:true}));
  }
  const shared = new URLSearchParams(filters);
  if (query.trim()) shared.set('q', query.trim());
  const href = pathname + '?' + shared + '#verified-results';
  return <>
    <div className="match-explorer-filters">
      <label className="match-search" htmlFor="match-opponent">Procurar adversário<input id="match-opponent" type="search" placeholder="Nome da equipa" value={query} onChange={event => {
        setQuery(event.target.value);
        if (params.has('q')) {
          params.delete('q');
          void navigate({search: params.toString(), hash}, {replace:true, preventScrollReset:true});
        }
      }} maxLength={80} autoComplete="off" spellCheck={false} /></label>
      <div className="calendar-filters" role="group" aria-label="Filtrar resultados">{(['all', 'win', 'loss'] as const).map(value => <button key={value} ref={value==='all'?allControl:undefined} type="button" aria-pressed={outcome === value} onClick={() => { change('result', value); }}>{value === 'all' ? 'Todas' : value === 'win' ? 'Vitórias' : 'Derrotas'}</button>)}</div>
      <label htmlFor="match-map-filter">Mapa<select id="match-map-filter" aria-label="Mapa" value={map} onChange={event => change('map', event.target.value)}><option value="all">Todos os mapas</option>{maps.map(value => <option key={value}>{value}</option>)}</select></label>
      <label htmlFor="match-order">Ordenar<select id="match-order" value={order} onChange={event => change('order', event.target.value)}><option value="newest">Mais recentes</option><option value="oldest">Mais antigas</option></select></label>
      {(outcome!=='all'||map!=='all'||query!==''||order!=='newest')&&<button type="button" className="utility-button" onClick={clearFilters}>Limpar filtros</button>}
      {shared.toString() && <CopyLink key={href} href={href} search />}
      <p className="mono" role="status">{matches.length} de {verifiedMatches.length} partidas</p>
    </div>
    {matches.length===0&&<p className="matchday-empty">Não há partidas com estes filtros. <button type="button" className="utility-button" onClick={clearFilters}>Mostrar todas as partidas</button></p>}
    <div className="verified-match-list">{matches.map(match => <article onPointerMove={positionMatchLight} key={match.id} id={`match-${match.id}`} tabIndex={-1} aria-label={`SHUSH vs ${match.opponent}, ${formatDate(match.date)}`} className={`verified-match ${match.shushScore > match.opponentScore ? 'is-win' : 'is-loss'}${selected===match.id?' is-linked':''}`}>
      <div className="verified-match-meta"><span className="result-mark">{match.shushScore > match.opponentScore ? 'Vitória' : 'Derrota'}</span><time dateTime={match.date}>{formatDate(match.date)}</time><span>{match.map}</span></div>
      <div className="verified-match-score"><strong>SHUSH</strong><span aria-label={`SHUSH ${match.shushScore}, ${match.opponent} ${match.opponentScore}`}>{match.shushScore}<small>:</small>{match.opponentScore}</span><strong>{match.opponent}</strong></div>
      <details className="match-detail" open={selected===match.id?true:undefined}><summary>Detalhes da partida <span aria-hidden="true">+</span></summary><div className="verified-match-source"><span>Verificado em <time dateTime={match.verifiedAt}>{formatDate(match.verifiedAt)}</time></span><a href={match.source} target="_blank" rel="noopener noreferrer" aria-label={`Ver SHUSH vs ${match.opponent} no Tracker.gg (nova janela)`}>Fonte · Tracker.gg <ArrowIcon /></a></div><div className="action-row" style={{alignItems:'flex-start'}}><StudioAction kind="match" match={match}/><CopyLink href={verifiedMatchHref(match)}/></div></details>
    </article>)}</div>
    <section className="map-performance" aria-labelledby="maps-title"><div><h3 id="maps-title">Mapa a mapa.</h3><p>Arquivo completo · {verifiedMatches.length} partidas. Os filtros só se aplicam à lista acima.</p></div><div className="map-performance-list">{performanceByMap.map(item => <div className="map-performance-row" key={item.map}><strong>{item.map}</strong><span>{item.played} {item.played === 1 ? 'partida' : 'partidas'} · {item.wins} V / {item.losses} D</span><meter min={0} max={100} value={item.rate} aria-label={`Taxa de vitória em ${item.map}`}>{item.rate}%</meter><b>{item.wins}/{item.played}</b></div>)}</div></section>
  </>;
}

function CopyLink({href, search}:{href:string; search?:boolean}) {
  const [state,setState]=useState<'idle'|'pending'|'copied'|'manual'>('idle');
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  const link=typeof window==='undefined'?'':new URL(href,window.location.origin).href;
  const copy=async()=>{
    setState('pending');
    const success=await copyText(link);
    if(mounted.current)setState(success?'copied':'manual');
  };
  return <div style={{minWidth:'min(100%, 11rem)',maxWidth:'100%'}}>
    <button type="button" className="utility-button" style={{minWidth:'min(100%, 11rem)'}} aria-label={search ? 'Copiar pesquisa' : 'Copiar ligação desta partida'} aria-busy={state==='pending'} disabled={state==='pending'} onClick={copy}>{state==='copied'?'Copiado':state==='pending'?'A copiar…':search?'Copiar pesquisa':'Copiar ligação'} <CopyIcon done={state==='copied'}/></button>
    <p className="action-feedback" role="status">{state==='copied'?search?'Ligação da pesquisa copiada.':'Ligação da partida copiada.':state==='manual'?'Seleciona a ligação abaixo para copiar.':''}</p>
    {state==='manual'&&<label className="manual-copy">{search ? 'Ligação da pesquisa' : 'Ligação da partida'}<input readOnly value={link} onFocus={event=>event.target.select()}/></label>}
  </div>;
}
