import {Icon} from './Icon';
import {planState} from './planState';

type Dish={active:boolean;id:number;name:string;category:string;note:string;ingredients:{name:string;amount:number;unit:string}[];last_cooked:string|null;days_since_cooked:number|null};
type Plan={day:string;dish_id:number|null;status:string};
type Event={day:string;dish_id:number};
type Props={
 celebratingDay?:string;
 suggestingDay?:string|null;
 suggestionReveal?:{day:string;id:number}|null;
 today:string;start:string;days:number;dishes:Dish[];plans:Plan[];history:Event[];busy:boolean;suggestionNotice:string|null;
 onReplace:(day:string)=>void;onChoose:(day:string)=>void;onConfirm:(day:string)=>void;onCook:(day:string,id:number)=>void;
 onChooseCooking:(day:string)=>void;onAddDish:(quick?:boolean)=>void;
};
const labels:Record<string,string>={suggested:'Vorschlag',confirmed:'Eingeplant',fixed:'Eingeplant',empty:'Bleibt frei'};
const format=(day:string,options:Intl.DateTimeFormatOptions)=>new Date(day+'T12:00:00').toLocaleDateString('de-DE',options);
function addDays(day:string,offset:number){const value=new Date(day+'T12:00:00Z');value.setUTCDate(value.getUTCDate()+offset);return value.toISOString().slice(0,10);}
export function WeeklyPlan({suggestingDay,suggestionReveal,celebratingDay,today,start,days,dishes,plans,history,busy,suggestionNotice,onReplace,onChoose,onConfirm,onCook,onChooseCooking,onAddDish}:Props){
 return <div className="plan-grid">{Array.from({length:days},(_,index)=>addDays(start||today,index)).map(day=>{
  const current=day===today,plan=plans.find(item=>item.day===day),event=history.find(item=>item.day===day);
  const dish=dishes.find(item=>item.id===(event?.dish_id??plan?.dish_id));
  const revealing=suggestionReveal?.day===day;
  const hasRecipe=!!dish&&(!!dish.note?.trim()||dish.ingredients.length>0);
  return <section className={'card day'+(current?' current':'')+(celebratingDay===day?' cooking-success':'')+(suggestingDay===day?' is-suggesting':'')} data-state={planState(day,today,plan?.status,!!event)} aria-label={current?'Heute im Wochenplan':undefined} key={day}>
   <div className="day-title"><div className="day-date"><span className="day-weekday">{format(day,{weekday:'long'})}</span><time dateTime={day} aria-current={current?'date':undefined}>{format(day,{day:'numeric',month:'long'})}</time></div><span className={'status '+(event?'cooked':plan?.status||'')}>{event?'✓ Gekocht':plan?labels[plan.status]:'Noch offen'}</span></div>
   {current&&<div className="current-day-heading"><span className="today-marker">Heute</span><span>Auf eurem Tisch</span></div>}
   <h3 key={`name-${revealing?suggestionReveal.id:0}`} className={revealing?'suggestion-reveal':undefined}>{dish?.name||(plan?.status==='empty'?'Freier Abend':current?'Was gibt es heute?':'Noch etwas Platz für Ideen.')}</h3>
   {dish&&<span key={`category-${revealing?suggestionReveal.id:0}`} className={'category'+(revealing?' suggestion-reveal':'')} data-category={dish.category}>{dish.category}</span>}
   {current&&dish&&<p className="current-dish-history">{dish.last_cooked?`Zuletzt gekocht am ${format(dish.last_cooked,{day:'numeric',month:'long'})} · vor ${dish.days_since_cooked} Tagen`:'Noch nie gekocht – ein guter Moment zum Ausprobieren.'}</p>}
   {current&&hasRecipe&&<details className="current-recipe"><summary>Notiz & Zutaten</summary>{dish!.note?.trim()&&<div><h4>Notiz & Zubereitung</h4><p className="pre">{dish!.note}</p></div>}{dish!.ingredients.length>0&&<div><h4>Zutaten</h4><ul>{dish!.ingredients.map((ingredient,index)=><li key={index}><span>{ingredient.name}</span><span>{ingredient.amount.toLocaleString('de-DE')} {ingredient.unit}</span></li>)}</ul></div>}</details>}
   {current&&!dish&&suggestionNotice&&<p className="current-suggestion-notice" role="status">{suggestionNotice}</p>}
   <div className="day-actions">
    {!(current&&event)&&<>
     {current&&!dish&&plan?.status!=='empty'?(suggestionNotice||!dishes.some(item=>item.active)?<button className="primary" disabled={busy} onClick={()=>onAddDish(!!suggestionNotice)}>{suggestionNotice?'Schnelles Gericht hinzufügen':'Erstes Gericht hinzufügen'}</button>:<button data-suggestion-refresh aria-busy={suggestingDay===day} disabled={busy} onClick={()=>onReplace(day)}><Icon name="refresh" size={18}/>Vorschlag holen</button>):<button data-suggestion-refresh aria-busy={suggestingDay===day} className="day-symbol" title="Neuer Vorschlag" aria-label={`${format(day,{day:'numeric',month:'long'})}: Neuer Vorschlag`} disabled={busy} onClick={()=>onReplace(day)}><Icon name="refresh"/></button>}
     <button disabled={busy} onClick={()=>onChoose(day)}>Selbst wählen</button>
     {dish&&!event&&<>
      {plan?.status!=='confirmed'&&plan?.status!=='fixed'&&<button className={current?'confirm-day':'day-symbol'} title="Einplanen" aria-label={`${format(day,{day:'numeric',month:'long'})}: Einplanen`} disabled={busy} onClick={()=>onConfirm(day)}><Icon name="check"/>{current&&'Einplanen'}</button>}
      {day<=today&&<button className={current?'primary cook-button':undefined} disabled={busy} onClick={()=>onCook(day,dish.id)}>{current&&<Icon name="pot" size={18}/>}Gekocht!</button>}
     </>}
    </>}
    {current&&event&&<button disabled={busy} onClick={()=>onChooseCooking(day)}>Gekochtes Gericht korrigieren</button>}
   </div>
  </section>;
 })}</div>;
}
