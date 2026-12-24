import type {ReactNode} from 'react';
import {Icon,type IconName} from './Icon';

type Props={tab:string;overdueCount:number;onNavigate:(tab:string)=>void;guestsEnabled:boolean;onHome?:()=>void;children:ReactNode};
const destinations:{name:string;icon:IconName;mobile?:string}[]=[
 {name:'Wochenplan',icon:'calendar',mobile:'Plan'},
 {name:'Gerichte',icon:'dishes'},
 {name:'Einkaufen',icon:'shopping'},
 {name:'Historie',icon:'history'},
];
export function Brand({onHome}:{onHome?:()=>void}){
 return <a className="brand" href="#" aria-label="Was essen wir? – Zur Startseite" onClick={event=>{event.preventDefault();onHome?.();}}><span className="brand-mark"><Icon name="pot" size={25}/></span><span>Was essen wir<span className="brand-punctuation">?</span></span></a>;
}
export function AppShell({tab,overdueCount,onNavigate,guestsEnabled,onHome,children}:Props){
 const links=guestsEnabled?[...destinations,{name:'Gäste & Mengen',icon:'users' as const,mobile:'Gäste'}]:destinations;
 const link=(item:typeof destinations[number])=>{
  const count=item.name==='Historie'?overdueCount:0;
  const label=count>0?`Historie, ${count} ${count===1?'offener Tag':'offene Tage'}`:item.name;
  return <button type="button" className={'nav-item'+(tab===item.name?' active':'')} aria-current={tab===item.name?'page':undefined} aria-label={label} key={item.name} onClick={()=>onNavigate(item.name)}>
   <Icon name={item.icon}/>
   <span className="nav-caption">
    <span className="nav-label">{item.name}</span>
    <span className="mobile-nav-label">{item.mobile??item.name}</span>
    {count>0 && <span className="nav-count">{count}</span>}
   </span>
  </button>;
 };
 return <div className="app-shell">
  <a className="skip-link" href="#main-content">Zum Inhalt</a>
  <aside className="sidebar">
   <Brand onHome={onHome??(()=>onNavigate('Wochenplan'))}/>
   <span className="workspace-label">EURE FAMILIENKÜCHE</span>
   <nav className="desktop-nav" aria-label="Hauptnavigation">{links.map(link)}</nav>
   <div className="sidebar-bottom"><button type="button" className={'nav-item'+(tab==='Einstellungen'?' active':'')} aria-current={tab==='Einstellungen'?'page':undefined} onClick={()=>onNavigate('Einstellungen')}><Icon name="settings"/>Einstellungen</button><small>Gemeinsam planen.<br/>Entspannt genießen.</small></div>
  </aside>
  <div className="main-shell">
   <header className="topbar"><div className="breadcrumb"><span>Eure Küche</span><Icon name="chevron" size={15}/><strong>{tab}</strong></div><div className="mobile-brand"><Brand onHome={onHome??(()=>onNavigate('Wochenplan'))}/></div><button type="button" className="settings-button" aria-label="Einstellungen" aria-current={tab==='Einstellungen'?'page':undefined} title="Einstellungen" onClick={()=>onNavigate('Einstellungen')}><Icon name="settings"/></button></header>
   {children}
  </div>
  <nav className="mobile-nav" aria-label="Mobile Hauptnavigation">{links.map(link)}</nav>
 </div>;
}
