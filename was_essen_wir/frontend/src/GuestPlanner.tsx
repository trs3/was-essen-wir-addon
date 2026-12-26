import React,{useEffect,useState} from 'react';
import {GuestData,GuestPerson,GuestMeal,GuestIngredient,guestFactor,guestMealAmount,peopleForMeals,wholeUnit} from './guestAmounts';
import {GuestPeople} from './GuestPeople';
import {Icon} from './Icon';

type Props={onDirtyChange?:(dirty:boolean)=>void;request:(path:string,method?:string,body?:unknown)=>Promise<any>;revision:number;onSaved:()=>Promise<void>};
const number=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:6});
// Also works over a household's HTTP LAN address, without crypto.randomUUID.
const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const ingredient=():GuestIngredient=>({id:id(),name:'',amount:1,unit:'Stück',whole:true});
const units=[{value:'Stück',label:'Stück'},{value:'g',label:'Gramm (g)'},{value:'kg',label:'Kilogramm (kg)'},{value:'ml',label:'Milliliter (ml)'},{value:'l',label:'Liter (l)'}];
export function GuestPlanner({onDirtyChange,request,revision,onSaved}:Props){
 const [data,setData]=useState<GuestData|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [draft,setDraft]=useState<GuestData|null>(null),[meal,setMeal]=useState<{value:GuestMeal;revision:number}|null>(null);
 const dirty=!!draft;
 useEffect(()=>{
  if(!dirty)return;
  onDirtyChange?.(true);
  function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true;}
  window.addEventListener('beforeunload',warn);
  return ()=>{window.removeEventListener('beforeunload',warn);onDirtyChange?.(false);};
 },[dirty,onDirtyChange]);
 useEffect(()=>{let active=true;request('/guests').then((next:GuestData)=>{if(active)setData(old=>!old||next.revision>=old.revision?next:old);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[revision,request]);
 async function save(next:GuestData){
  if(busy)return false;
  setBusy(true);setError('');setMessage('');
  try{const saved:GuestData=await request('/guests','PUT',next);setData(saved);setMessage('Gespeichert.');await onSaved();return true;}
  catch(e){setError((e as Error).message);try{const current=await request('/guests');setData(current);}catch{/* Keep the last known state if the connection is unavailable. */}return false;}
  finally{setBusy(false);}
 }
 if(!data)return <section className="card"><p role="status">Gäste & Mengen wird geladen …</p>{error&&<p role="alert">{error}</p>}</section>;
 const current=data, existingMeal=data.meals.find(item=>item.id===meal?.value.id), factor=guestFactor(current),selected=current.people.filter(p=>current.selected.includes(p.id));
 async function deleteMeal(){
  if(!meal||!existingMeal||busy)return;
  if(!confirm(`„${existingMeal.name}“ aus Gäste & Mengen löschen?`))return;
  const meals=current.meals.filter(item=>item.id!==existingMeal.id);
  if(await save({...current,revision:meal.revision,meals,people:peopleForMeals(current.people,current.meals,meals)}))setMeal(null);
 }
 const locked=busy||!!draft;
 function choose(personId:string,include:boolean){if(busy||!current.people.some(p=>p.id===personId))return;const selected=include?Array.from(new Set([...current.selected,personId])):current.selected.filter(p=>p!==personId);if(selected.length!==current.selected.length)void save({...current,selected});}
 const personButton=(p:GuestPerson)=>{const active=current.selected.includes(p.id);return <button type="button" key={p.id} className="guest-person" disabled={locked} onClick={()=>choose(p.id,!active)} aria-label={p.name} aria-pressed={active}><span>{p.name}<small>Faktor {number(p.factor)}{p.overrides?.length?` · ${p.overrides.length} ${p.overrides.length===1?'Ausnahme':'Ausnahmen'}`:''}</small></span></button>;};
 return <div className="guest-planner">
 {error&&<div className="error" role="alert">{error}<button onClick={()=>setError('')} aria-label="Fehler schließen">×</button></div>}
 {draft&&<p>Speichert oder verwerft zuerst die Änderungen unter „Personen verwalten“, um die Tischrunde oder Gerichte zu ändern.</p>}
 <p className="guest-save-status" role="status" aria-live="polite">{busy?'Wird gespeichert …':message}</p>
 <section className="card guest-table" aria-label="Anwesende Personen"><span className="eyebrow">WER ISST MIT?</span><div className="section-title"><h3>Am Tisch</h3><span>{selected.length} {selected.length===1?'Person':'Personen'} · {number(factor)} Portionen</span></div><div className="guest-people">{current.people.map(personButton)}</div>{!current.people.length&&<p>Noch keine Personen angelegt. Legt euren Haushalt und eure Gäste unter „Personen verwalten“ an.</p>}{selected.length>0&&<button className="link" disabled={locked} onClick={()=>save({...current,selected:[]})}>Auswahl leeren</button>}<small>Antippen aktiviert oder deaktiviert eine Person. Grün bedeutet dabei. Eure Auswahl wird gemeinsam gespeichert.</small></section>
 {meal&&<section className="card guest-editor"><h3>{current.meals.some(m=>m.id===meal.value.id)?'Gericht bearbeiten':'Neues Gericht'}</h3><form onSubmit={async e=>{e.preventDefault();const m={...meal.value,name:meal.value.name.trim(),ingredients:meal.value.ingredients.map(i=>({...i,name:i.name.trim(),unit:i.unit.trim()}))};const meals=[...current.meals.filter(x=>x.id!==m.id),m];if(await save({...current,revision:meal.revision,meals,people:peopleForMeals(current.people,current.meals,meals)}))setMeal(null);}}><fieldset disabled={locked}><label className="guest-name-field">Gericht oder Mahlzeit<input autoFocus required maxLength={120} placeholder="z. B. Frühstück oder Spaghetti" value={meal.value.name} onChange={e=>setMeal({...meal,value:{...meal.value,name:e.target.value}})}/></label><p>Zutaten für <strong>eine normale Portion (Faktor 1)</strong>. Zum Beispiel 2 Brötchen und 1 Ei oder 125 g Nudeln. „Ganze Stück“ rundet erst die Gesamtmenge auf.</p>{current.people.some(p=>p.overrides?.some(item=>item.meal_id===meal.value.id))&&<p className="guest-override-note">Für dieses Gericht sind individuelle Mengen hinterlegt. Bei g/kg und ml/l werden sie umgerechnet. Entfernte Zutaten und andere Einheitenwechsel setzen die zugehörigen Ausnahmen zurück.</p>}<div className="guest-ingredients">{meal.value.ingredients.map((i,index)=>{
 function update(patch:Partial<GuestIngredient>){setMeal({...meal!,value:{...meal!.value,ingredients:meal!.value.ingredients.map((item,n)=>n===index?{...item,...patch}:item)}});}
 return <div className="guest-ingredient" key={i.id??index}><label className="guest-name-field">Zutat<input required maxLength={120} placeholder="z. B. Brötchen" value={i.name} onChange={e=>update({name:e.target.value})}/></label><label>Menge pro Portion<input required type="number" min="0.000001" max="1000000" step="any" value={i.amount} onChange={e=>update({amount:e.target.valueAsNumber})}/></label><label>Einheit<select value={i.unit} onChange={e=>update({unit:e.target.value,whole:wholeUnit(e.target.value)})}>{!units.some(unit=>unit.value===i.unit)&&<option value={i.unit}>{i.unit}</option>}{units.map(unit=><option key={unit.value} value={unit.value}>{unit.label}</option>)}</select></label><label className="check"><input type="checkbox" checked={i.whole} onChange={e=>update({whole:e.target.checked})}/>Ganze Stück</label><button type="button" disabled={meal.value.ingredients.length===1} aria-label={`Zutat ${index+1} entfernen`} onClick={()=>setMeal({...meal,value:{...meal.value,ingredients:meal.value.ingredients.filter((_,n)=>n!==index)}})}>×</button></div>;
 })}</div><button type="button" disabled={meal.value.ingredients.length>=100} onClick={()=>setMeal({...meal,value:{...meal.value,ingredients:[...meal.value.ingredients,ingredient()]}})}>＋ Zutat</button><div className="guest-actions">{existingMeal&&<button type="button" className="guest-icon-button guest-delete-button" disabled={locked} aria-label={`Gericht ${existingMeal.name} löschen`} title="Gericht löschen" onClick={deleteMeal}><Icon name="trash" size={20}/></button>}<button type="button" onClick={()=>setMeal(null)}>Abbrechen</button><button className="primary">Gericht speichern</button></div></fieldset></form></section>}
 <div className="section-title"><div><h3>Mengen für eure Runde</h3><p>Jedes Gericht ist eine eigene Mahlzeit für dieselben ausgewählten Personen. Individuelle Mengen haben Vorrang vor dem Portionsfaktor.</p></div><button className="primary" disabled={locked} onClick={()=>{setMeal({value:{id:id(),name:'',ingredients:[ingredient()]},revision:current.revision});}}>＋ Gericht</button></div>
 {!current.meals.length&&<section className="card empty"><h3>Was kommt auf den Tisch?</h3><p>Legt Frühstück, Spaghetti oder eure anderen Gerichte mit Mengen pro Portion an.</p></section>}
 <div className="guest-meals" aria-live="polite" aria-label="Berechnete Mengen">{current.meals.map(m=><section className="card" key={m.id}><div className="section-title"><h3>{m.name}</h3><button type="button" className="guest-icon-button" disabled={locked} aria-label={`${m.name} bearbeiten`} title="Gericht bearbeiten" onClick={()=>{setMeal({value:{...m,ingredients:m.ingredients.map(i=>({...i}))},revision:current.revision});}}><Icon name="pencil" size={20}/></button></div><ul className="guest-totals">{m.ingredients.map((i,index)=><li key={index}><span>{i.name}<small>{number(i.amount)} {i.unit} pro Portion</small></span><strong>{number(guestMealAmount(current,m,i))} {i.unit}</strong></li>)}</ul>{!selected.length&&<p>Wählt Personen aus, um die benötigten Mengen zu sehen.</p>}</section>)}</div>
 <GuestPeople data={draft??current} dirty={!!draft} stale={!!draft&&draft.revision!==current.revision} busy={busy} editingMeal={!!meal} error={error} newId={id}
 onChange={next=>{setDraft(next);setMessage('');setError('');}}
 onSave={async next=>{if(await save(next))setDraft(null);}}/>
 </div>;
}
