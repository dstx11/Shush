import {useEffect,useRef,useState,type PointerEvent} from 'react';
import '../../styles/season-effects.css';
import {useQuietMotion} from '../../hooks/useQuietMotion';
import {players} from '../../data/players';
import {lisbonDate} from '../../seasonal/calendar.mjs';
import {useSeason} from '../../seasonal/SeasonProvider';
import {AppLink} from '../ui/AppLink';
import {ArrowIcon} from '../ui/ArrowIcon';
import {copyText} from '../../lib/browser-transfer';

function DuoQueue(){
 const [first,setFirst]=useState('');
 const [second,setSecond]=useState('');
 const [status,setStatus]=useState('');
 const message=(first.trim()||'PLAYER 01')+' + '+(second.trim()||'PLAYER 02')+' / DUO QUEUE / SHUSH';
 return <div className="season-duo">
  <div className="season-duo-heading"><span>DUO QUEUE / 02</span><span>SHUSH EDITION</span></div>
  <div className="season-duo-fields"><label>Primeiro nick<input value={first} maxLength={18} onChange={e=>{setFirst(e.target.value);setStatus('');}} placeholder="PLAYER 01"/></label><span aria-hidden="true">+</span><label>Segundo nick<input value={second} maxLength={18} onChange={e=>{setSecond(e.target.value);setStatus('');}} placeholder="PLAYER 02"/></label></div>
  <div className={'season-duo-link'+(first.trim()&&second.trim()?' is-complete':'')} aria-hidden="true">
  <span>{first.trim()||'PLAYER 01'}</span><svg viewBox="0 0 190 60" fill="none"><circle cx="15" cy="30" r="9"/><path d="M28 30H162" strokeDasharray="4 8"/><circle cx="175" cy="30" r="9"/></svg><span>{second.trim()||'PLAYER 02'}</span>
  </div><p className="season-duo-output">{message}</p>
  <button type="button" onClick={async()=>setStatus(await copyText(message)?'Mensagem copiada.':'Não foi possível copiar.')}>Copiar cartão <ArrowIcon/></button>
  <span role="status" className="season-duo-status">{status}</span>
 </div>;
}

function remainingMs(){
 const now=new Date();
 const date=lisbonDate(now);
 return date.month===12?Math.max(0,Date.UTC(date.year+1,0,1)-now.getTime()):0;
}
function NewYearCounter(){
 const stage=useRef<HTMLDivElement>(null);
 const quiet=useQuietMotion();
 const [show,setShow]=useState<boolean|null>(null);
 const active=show??!quiet;
 const [remaining,setRemaining]=useState(()=>Math.ceil(remainingMs()/1000));
 useEffect(()=>{
  const node=stage.current;
  if(!node)return;
  let timer=0,visible=typeof IntersectionObserver==='undefined';
  const update=()=>{
   window.clearTimeout(timer);
   if(document.hidden)return;
   const ms=remainingMs();
   setRemaining(Math.ceil(ms/1000));
   if(ms>0)timer=window.setTimeout(update,active&&visible?(ms%1000||1000):Math.min(ms,2_147_483_647));
  };
  const observer=visible?null:new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();});
  observer?.observe(node);
  document.addEventListener('visibilitychange',update);
  update();
  return()=>{observer?.disconnect();window.clearTimeout(timer);document.removeEventListener('visibilitychange',update);};
 },[active]);
 const days=Math.floor(remaining/86400),hours=Math.floor(remaining/3600)%24,mins=Math.floor(remaining/60)%60,secs=remaining%60;
 return <div ref={stage} className="season-counter" role="group" aria-label={remaining ? "Contagem decrescente até ao Ano Novo" : "Ano Novo"}>
  <span className="season-scene-kicker">SHUSH / NEXT ROUND</span>
  <div className="season-counter-orbit" aria-hidden="true"><span/><span/><span/></div>
  <strong className="season-counter-round">{remaining?'00':'01'}</strong>
  {remaining>0 && <button type="button" className="utility-button" aria-expanded={active} onClick={()=>setShow(!active)}>{active?'Ocultar contagem':'Mostrar contagem'}</button>}
  <div className="season-counter-readout" role="timer" aria-live="off">{remaining ? !active ? <strong>1 de janeiro · 00h00 em Lisboa</strong> : <><span>{String(days).padStart(2,'0')}<small>DIAS</small></span><span>{String(hours).padStart(2,'0')}<small>HORAS</small></span><span>{String(mins).padStart(2,'0')}<small>MIN</small></span><span>{String(secs).padStart(2,'0')}<small>SEG</small></span></>:<strong>ROUND 01 / LET'S GO</strong>}</div>
 </div>;
}
function IncognitoScene(){
 const [index,setIndex]=useState(0);
 const [revealed,setRevealed]=useState(false);
 const player=players[index];
 return <div className="season-incognito">
  <span className="season-scene-kicker">INCOGNITO / IDENTIDADE {String(index+1).padStart(2,'0')}</span>
  <div className={'season-incognito-art'+(revealed?' is-revealed':'')}>
   <div className="season-incognito-tape" aria-hidden="true"><span>UNKNOWN</span><span>{revealed?'IDENTIFIED':'INCOGNITO'}</span></div>
   <div className="season-incognito-confetti" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i}/>)}</div>
   {player.avatar?<img src={player.avatar} alt="" loading="lazy" decoding="async" width="768" height="768" style={{objectPosition:player.portraitPosition}}/>:null}
   <svg viewBox="0 0 320 180" aria-hidden="true" className="season-incognito-mask"><path d="M20 48 Q87 15 160 47 Q230 15 300 48 L283 140 L160 173 L37 140Z" fill="currentColor"/><path d="M42 77 Q88 48 139 87 Q92 124 42 77Z M181 87 Q229 48 279 77 Q229 124 181 87Z" fill="#1b1724"/></svg>
   <strong>{revealed?player.displayName:'???'}</strong>
  </div>
  <div className="season-scene-actions"><button type="button" aria-pressed={revealed} onClick={()=>setRevealed(v=>!v)}>{revealed?'Esconder nick':'Revelar nick'}</button><button type="button" onClick={()=>{setIndex(i=>(i+1)%players.length);setRevealed(false);}}>Outro jogador ↗</button></div>
 </div>;
}
const secrets=[
 {hint:'01 / ORIGEM',body:'O nome SHUSH nasceu em 2022, entre partidas e conversas.'},
 {hint:'02 / NICKS',body:'O que começou como uma brincadeira tornou-se uma identidade partilhada.'},
 {hint:'03 / SÍMBOLO',body:'Até os símbolos guardam um pouco da nossa história.'}
];
function HiddenScene(){
 const [open,setOpen]=useState<number[]>([]);
 return <div className="season-hidden"><span className="season-scene-kicker">HIDDEN / 03 PISTAS</span>
  <div className="season-hidden-progress" role="status" aria-live="polite"><strong>{open.length} / 03</strong><span>{open.length===3?'Todas as pistas reveladas':'Pistas descobertas'}</span><div aria-hidden="true"><i style={{width:(open.length/3*100)+'%'}}/></div></div>
  <div className="season-hidden-grid">{secrets.map((item,index)=><button key={item.hint} type="button" aria-expanded={open.includes(index)} onClick={()=>setOpen(current=>current.includes(index)?current.filter(i=>i!==index):[...current,index])}>
   <svg viewBox="0 0 96 122" aria-hidden="true"><path d="M48 4C24 4 5 41 5 72C5 99 24 117 48 117S91 99 91 72C91 41 72 4 48 4Z" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M7 74Q48 48 89 74 M19 100Q48 83 77 100" fill="none" stroke="currentColor"/></svg>
   <span>{item.hint}</span><strong>{open.includes(index)?item.body:'Descobrir'}</strong>
  </button>)}</div></div>;
}
function AfterhoursScene(){
 const [night,setNight]=useState(true);
 return <div className={'season-afterhours'+(night?' is-night':' is-day')}>
  <span className="season-scene-kicker">SHUSH / AFTERHOURS</span>
  <div className="season-afterhours-stars" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i}/>)}</div>
  <div className="season-afterhours-orb" aria-hidden="true"/><div className="season-afterhours-horizon" aria-hidden="true"/>
  <div className="season-afterhours-waves" aria-hidden="true"><i/><i/><i/></div>
  <strong>{night?'A última?':'Já amanheceu.'}</strong>
  <button type="button" aria-pressed={!night} onClick={()=>setNight(v=>!v)}>{night?'Ver o amanhecer':'Voltar à noite'}</button>
 </div>;
}
function DeadSilenceScene(){
 const [lights,setLights]=useState(false);
 const stage=useRef<HTMLDivElement>(null);
 const frame=useRef(0);
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
 const illuminate=(event:PointerEvent<HTMLDivElement>)=>{
  if(event.pointerType!=='mouse'||lights)return;
  const rect=event.currentTarget.getBoundingClientRect();
  const x=Math.max(0,Math.min(100,(event.clientX-rect.left)/rect.width*100));
  const y=Math.max(0,Math.min(100,(event.clientY-rect.top)/rect.height*100));
  cancelAnimationFrame(frame.current);
  frame.current=requestAnimationFrame(()=>{
   stage.current?.style.setProperty('--torch-x',x+'%');
   stage.current?.style.setProperty('--torch-y',y+'%');
  });
 };
 return <div ref={stage} onPointerMove={illuminate} className={'season-dead-silence'+(lights?' is-lit':'')}>
  <span className="season-scene-kicker">SHUSH / DEAD SILENCE</span>
  <div className="season-dead-fog" aria-hidden="true"/><div className="season-dead-tracks" aria-hidden="true"><i/><i/><i/></div>
  <div className="season-dead-sign" aria-hidden="true">SHUSH<span>.</span></div>
  <strong>{lights?'Encontrei-te.':'Ouviste aquilo?'}</strong>
  <button type="button" aria-pressed={lights} onClick={()=>setLights(v=>!v)}>{lights?'Apagar luzes':'Acender luzes'}</button>
 </div>;
}
export default function SeasonFeature(){
 const {id,theme}=useSeason();
 if(id==='base'||id==='christmas')return null;
 const href=id==='newyear'?'/esports/valorant/premier':id==='easter'?'/company':'/esports/valorant/roster';
 const scene=id==='valentines'?<DuoQueue/>:id==='newyear'?<NewYearCounter/>:id==='carnival'?<IncognitoScene/>:id==='easter'?<HiddenScene/>:id==='summer'?<AfterhoursScene/>:id==='halloween'?<DeadSilenceScene/>:null;
 return <section className="shell season-feature" aria-labelledby="season-feature-heading">
  <div className="season-feature-heading"><span className="section-kicker">{theme.label} / EXPERIÊNCIA</span><h2 id="season-feature-heading">{theme.feature}</h2><p>{theme.featureBody}</p><AppLink className="editorial-link" href={href}>{id==='newyear'?'Ver partidas':id==='easter'?'Conhecer a origem':'Conhecer o roster'} <ArrowIcon/></AppLink></div>
  <div className={'season-feature-stage season-feature-'+id}>
   <div className="season-feature-environment" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i}/>)}</div>
   {scene}
   <span className="season-feature-mark" aria-hidden="true">{theme.intro} / SHUSH</span>
  </div>
 </section>;
}
