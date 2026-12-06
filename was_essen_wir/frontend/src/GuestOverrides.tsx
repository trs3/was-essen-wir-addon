import React from 'react';
import {GuestMeal,GuestPerson,guestAmount} from './guestAmounts';

type Props={person:GuestPerson;meals:GuestMeal[];onChange:(person:GuestPerson)=>void};
export function GuestOverrides({person,meals,onChange}:Props){
 const overrides=person.overrides??[];
 const ingredients=meals.flatMap(meal=>meal.ingredients.filter(ingredient=>ingredient.id).map(ingredient=>({meal,ingredient,key:JSON.stringify([meal.id,ingredient.id])})));
 const available=ingredients.filter(({meal,ingredient})=>!overrides.some(item=>item.meal_id===meal.id&&item.ingredient_id===ingredient.id));
 return <details className="guest-overrides" open={overrides.length>0}>
  <summary>Individuelle Mengen{overrides.length>0?` (${overrides.length})`:''}</summary>
  <p>Hier könnt ihr feste Mengen für einzelne Zutaten festlegen, zum Beispiel 1 Ei pro Kind. Diese Menge ersetzt den Portionsfaktor für diese Zutat. 0 bedeutet: nichts davon.</p>
  {overrides.map((override,index)=>{
   const selected=ingredients.find(({meal,ingredient})=>meal.id===override.meal_id&&ingredient.id===override.ingredient_id);
   return <div className="guest-override" key={JSON.stringify([override.meal_id,override.ingredient_id])}>
    <label>Gericht & Zutat<select value={JSON.stringify([override.meal_id,override.ingredient_id])} onChange={event=>{
     const next=ingredients.find(item=>item.key===event.target.value);
     if(next)onChange({...person,overrides:overrides.map((item,n)=>n===index?{meal_id:next.meal.id,ingredient_id:next.ingredient.id!,amount:guestAmount(next.ingredient,person.factor)}:item)});
    }}>{meals.map(meal=><optgroup key={meal.id} label={meal.name}>{ingredients.filter(item=>item.meal.id===meal.id&&(item===selected||available.includes(item))).map(item=><option key={item.key} value={item.key}>{meal.name} → {item.ingredient.name}</option>)}</optgroup>)}</select></label>
    <label>Feste Menge ({selected?.ingredient.unit??''})<input type="number" required min="0" max="1000000" step="any" value={override.amount} onChange={event=>onChange({...person,overrides:overrides.map((item,n)=>n===index?{...item,amount:event.target.valueAsNumber}:item)})}/></label>
    <button type="button" aria-label={`Individuelle Menge ${index+1} entfernen`} onClick={()=>onChange({...person,overrides:overrides.filter((_,n)=>n!==index)})}>×</button>
   </div>;
  })}
  {ingredients.length>0?<button type="button" disabled={!available.length} onClick={()=>{
   const next=available[0];
   if(next)onChange({...person,overrides:[...overrides,{meal_id:next.meal.id,ingredient_id:next.ingredient.id!,amount:guestAmount(next.ingredient,person.factor)}]});
  }}>＋ Individuelle Menge</button>:<p>Legt zuerst ein Gericht mit Zutaten an.</p>}
  <small>Entfernt ihr eine Ausnahme, gilt wieder der Portionsfaktor.</small>
 </details>;
}
