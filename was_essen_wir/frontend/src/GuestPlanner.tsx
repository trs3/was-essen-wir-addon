import React,{useEffect,useState} from 'react';
import {GuestData,GuestPerson,GuestMeal,GuestIngredient,guestFactor,guestMealAmount,peopleForMeals,wholeUnit} from './guestAmounts';
import {GuestOverrides} from './GuestOverrides';
import {Icon} from './Icon';

type Props={request:(path:string,method?:string,body?:unknown)=>Promise<any>;revision:number;onSaved:()=>Promise<void>};
const number=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:6});
// Also works over a household's HTTP LAN address, without crypto.randomUUID.
const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const ingredient=():GuestIngredient=>({id:id(),name:'',amount:1,unit:'Stück',whole:true});
const units=[{value:'Stück',label:'Stück'},{value:'g',label:'Gramm (g)'},{value:'kg',label:'Kilogramm (kg)'},{value:'ml',label:'Milliliter (ml)'},{value:'l',label:'Liter (l)'}];
export function GuestPlanner({request,revision,onSaved}:Props){
 const [data,setData]=useState<GuestData|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [person,setPerson]=useState<{value:GuestPerson;revision:number}|null>(null),[meal,setMeal]=useState<{value:GuestMeal;revision:number}|null>(null);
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
 const sortDisabled=busy||!!person||!!meal;
 function movePerson(index:number,offset:-1|1){
  const people=[...current.people];
  const target=index+offset;
  if(sortDisabled||!people[target])return;
  [people[index],people[target]]=[people[target],people[index]];
  void save({...current,people});
 }
 function sortNames(direction:1|-1){
  const people=[...current.people].sort((a,b)=>direction*a.name.localeCompare(b.name,'de',{sensitivity:'base',numeric:true}));
  if(people.some((p,i)=>p!==current.people[i]))void save({...current,people});
 }
 function choose(personId:string,include:boolean){if(busy||!current.people.some(p=>p.id===personId))return;const selected=include?Array.from(new Set([...current.selected,personId])):current.selected.filter(p=>p!==personId);if(selected.length!==current.selected.length)void save({...current,selected});}
 const personButton=(p:GuestPerson)=>{const active=current.selected.includes(p.id);return <button type="button" key={p.id} className="guest-person" disabled={busy} onClick={()=>choose(p.id,!active)} aria-label={p.name} aria-pressed={active}><span>{p.name}<small>Faktor {number(p.factor)}{p.overrides?.length?` · ${p.overrides.length} ${p.overrides.length===1?'Ausnahme':'Ausnahmen'}`:''}</small></span></button>;};
 return <div className="guest-planner">
 {error&&<div className="error" role="alert">{error}<button onClick={()=>setError('')} aria-label="Fehler schließen">×</button></div>}
 <p className="guest-save-status" role="status" aria-live="polite">{busy?'Wird gespeichert …':message}</p>
 <section className="card guest-table" aria-label="Anwesende Personen"><span className="eyebrow">WER ISST MIT?</span><div className="section-title"><h3>Am Tisch</h3><span>{selected.length} {selected.length===1?'Person':'Personen'} · {number(factor)} Portionen</span></div><div className="guest-people">{current.people.map(personButton)}</div>{!current.people.length&&<p>Noch keine Personen angelegt. Legt euren Haushalt und eure Gäste unter „Personen verwalten“ an.</p>}{selected.length>0&&<button className="link" disabled={busy} onClick={()=>save({...current,selected:[]})}>Auswahl leeren</button>}<small>Antippen aktiviert oder deaktiviert eine Person. Grün bedeutet dabei. Eure Auswahl wird gemeinsam gespeichert.</small></section>
 {meal&&<section className="card guest-editor"><h3>{current.meals.some(m=>m.id===meal.value.id)?'Gericht bearbeiten':'Neues Gericht'}</h3><form onSubmit={async e=>{e.preventDefault();const m={...meal.value,name:meal.value.name.trim(),ingredients:meal.value.ingredients.map(i=>({...i,name:i.name.trim(),unit:i.unit.trim()}))};const meals=[...current.meals.filter(x=>x.id!==m.id),m];if(await save({...current,revision:meal.revision,meals,people:peopleForMeals(current.people,current.meals,meals)}))setMeal(null);}}><fieldset disabled={busy}><label className="guest-name-field">Gericht oder Mahlzeit<input autoFocus required maxLength={120} placeholder="z. B. Frühstück oder Spaghetti" value={meal.value.name} onChange={e=>setMeal({...meal,value:{...meal.value,name:e.target.value}})}/></label><p>Zutaten für <strong>eine normale Portion (Faktor 1)</strong>. Zum Beispiel 2 Brötchen und 1 Ei oder 125 g Nudeln. „Ganze Stück“ rundet erst die Gesamtmenge auf.</p>{current.people.some(p=>p.overrides?.some(item=>item.meal_id===meal.value.id))&&<p className="guest-override-note">Für dieses Gericht sind individuelle Mengen hinterlegt. Bei g/kg und ml/l werden sie umgerechnet. Entfernte Zutaten und andere Einheitenwechsel setzen die zugehörigen Ausnahmen zurück.</p>}<div className="guest-ingredients">{meal.value.ingredients.map((i,index)=>{
 function update(patch:Partial<GuestIngredient>){setMeal({...meal!,value:{...meal!.value,ingredients:meal!.value.ingredients.map((item,n)=>n===index?{...item,...patch}:item)}});}
 return <div className="guest-ingredient" key={i.id??index}><label className="guest-name-field">Zutat<input required maxLength={120} placeholder="z. B. Brötchen" value={i.name} onChange={e=>update({name:e.target.value})}/></label><label>Menge pro Portion<input required type="number" min="0.000001" max="1000000" step="any" value={i.amount} onChange={e=>update({amount:e.target.valueAsNumber})}/></label><label>Einheit<select value={i.unit} onChange={e=>update({unit:e.target.value,whole:wholeUnit(e.target.value)})}>{!units.some(unit=>unit.value===i.unit)&&<option value={i.unit}>{i.unit}</option>}{units.map(unit=><option key={unit.value} value={unit.value}>{unit.label}</option>)}</select></label><label className="check"><input type="checkbox" checked={i.whole} onChange={e=>update({whole:e.target.checked})}/>Ganze Stück</label><button type="button" disabled={meal.value.ingredients.length===1} aria-label={`Zutat ${index+1} entfernen`} onClick={()=>setMeal({...meal,value:{...meal.value,ingredients:meal.value.ingredients.filter((_,n)=>n!==index)}})}>×</button></div>;
 })}</div><button type="button" disabled={meal.value.ingredients.length>=100} onClick={()=>setMeal({...meal,value:{...meal.value,ingredients:[...meal.value.ingredients,ingredient()]}})}>＋ Zutat</button><div className="guest-actions">{existingMeal&&<button type="button" className="guest-icon-button guest-delete-button" disabled={busy} aria-label={`Gericht ${existingMeal.name} löschen`} title="Gericht löschen" onClick={deleteMeal}><Icon name="trash" size={20}/></button>}<button type="button" onClick={()=>setMeal(null)}>Abbrechen</button><button className="primary">Gericht speichern</button></div></fieldset></form></section>}
 <div className="section-title"><div><h3>Mengen für eure Runde</h3><p>Jedes Gericht ist eine eigene Mahlzeit für dieselben ausgewählten Personen. Individuelle Mengen haben Vorrang vor dem Portionsfaktor.</p></div><button className="primary" disabled={busy} onClick={()=>{setPerson(null);setMeal({value:{id:id(),name:'',ingredients:[ingredient()]},revision:current.revision});}}>＋ Gericht</button></div>
 {!current.meals.length&&<section className="card empty"><h3>Was kommt auf den Tisch?</h3><p>Legt Frühstück, Spaghetti oder eure anderen Gerichte mit Mengen pro Portion an.</p></section>}
 <div className="guest-meals" aria-live="polite" aria-label="Berechnete Mengen">{current.meals.map(m=><section className="card" key={m.id}><div className="section-title"><h3>{m.name}</h3><button type="button" className="guest-icon-button" disabled={busy} aria-label={`${m.name} bearbeiten`} title="Gericht bearbeiten" onClick={()=>{setPerson(null);setMeal({value:{...m,ingredients:m.ingredients.map(i=>({...i}))},revision:current.revision});}}><Icon name="pencil" size={20}/></button></div><ul className="guest-totals">{m.ingredients.map((i,index)=><li key={index}><span>{i.name}<small>{number(i.amount)} {i.unit} pro Portion</small></span><strong>{number(guestMealAmount(current,m,i))} {i.unit}</strong></li>)}</ul>{!selected.length&&<p>Wählt Personen aus, um die benötigten Mengen zu sehen.</p>}</section>)}</div>
 <details className="card guest-management"><summary>Personen verwalten</summary><div className="guest-manage-toolbar"><button type="button" disabled={busy} onClick={()=>{setMeal(null);setPerson({value:{id:id(),name:'',factor:1},revision:current.revision});}}>Person hinzufügen</button></div>
 {person&&<section className="card guest-editor"><h3>{current.people.some(p=>p.id===person.value.id)?'Person bearbeiten':'Neue Person'}</h3><form onSubmit={async e=>{e.preventDefault();const p={...person.value,name:person.value.name.trim()};if(await save({...current,revision:person.revision,people:current.people.some(x=>x.id===p.id)?current.people.map(x=>x.id===p.id?p:x):[...current.people,p]}))setPerson(null);}}><fieldset disabled={busy}><div className="guest-person-fields"><label className="guest-name-field">Name<input autoFocus required maxLength={120} value={person.value.name} onChange={e=>setPerson({...person,value:{...person.value,name:e.target.value}})}/></label><label>Portionsfaktor<input required type="number" min="0" max="10" step="any" value={person.value.factor} onChange={e=>setPerson({...person,value:{...person.value,factor:e.target.valueAsNumber}})}/></label></div><p>1 = normale Portion · 0,5 = halbe Portion · 1,5 = anderthalb Portionen. Der Faktor gilt als Standard für alle Zutaten und Gerichte.</p><GuestOverrides person={person.value} meals={current.meals} onChange={value=>setPerson({...person,value})}/><div className="guest-actions"><button type="button" onClick={()=>setPerson(null)}>Abbrechen</button><button className="primary">Person speichern</button></div></fieldset></form></section>}
 {current.people.length>1&&<div className="guest-sort">
  <strong>Namen sortieren</strong>
  <button type="button" disabled={sortDisabled} onClick={()=>sortNames(1)}>A–Z</button>
  <button type="button" disabled={sortDisabled} onClick={()=>sortNames(-1)}>Z–A</button>
 </div>}
 <div className="guest-manage">{current.people.map((p,index)=><div key={p.id}><span>{p.name} <small>Faktor {number(p.factor)}{p.overrides?.length?` · ${p.overrides.length} ${p.overrides.length===1?'Ausnahme':'Ausnahmen'}`:''}</small></span>
 {current.people.length>1&&<>
  <button type="button" className="guest-icon-button" disabled={sortDisabled||index===0} aria-label={`${p.name} nach oben`} onClick={()=>movePerson(index,-1)}><Icon name="chevron" style={{transform:'rotate(-90deg)'}}/></button>
  <button type="button" className="guest-icon-button" disabled={sortDisabled||index===current.people.length-1} aria-label={`${p.name} nach unten`} onClick={()=>movePerson(index,1)}><Icon name="chevron" style={{transform:'rotate(90deg)'}}/></button>
 </>}
 <button type="button" className="guest-icon-button" title="Person bearbeiten" disabled={busy} aria-label={`${p.name} bearbeiten`} onClick={()=>{setMeal(null);setPerson({value:{...p,overrides:p.overrides?.map(item=>({...item}))},revision:current.revision});}}><Icon name="pencil" size={20}/></button><button type="button" className="guest-icon-button guest-delete-button" title="Person löschen" disabled={busy} aria-label={`${p.name} löschen`} onClick={async()=>{if(confirm(`„${p.name}“ löschen? Die Person wird auch vom Tisch entfernt.`)){if(await save({...current,people:current.people.filter(x=>x.id!==p.id),selected:current.selected.filter(x=>x!==p.id)}))setPerson(null);}}}><Icon name="trash" size={20}/></button></div>)}</div></details>
 </div>;
}
