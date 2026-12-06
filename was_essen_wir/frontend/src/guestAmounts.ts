export type PortionOverride={meal_id:string;ingredient_id:string;amount:number};
export type GuestPerson={id:string;name:string;factor:number;overrides?:PortionOverride[]};
export type GuestIngredient={id?:string;name:string;amount:number;unit:string;whole:boolean};
export type GuestMeal={id:string;name:string;ingredients:GuestIngredient[]};
export type GuestData={people:GuestPerson[];meals:GuestMeal[];selected:string[];revision:number};
export function guestFactor(data:GuestData){
 return data.people.filter(person=>data.selected.includes(person.id)).reduce((total,person)=>total+person.factor,0);
}
function roundAmount(amount:number,whole:boolean){
 // Round decimal noise before rounding indivisible items up.
 const rounded=Number(amount.toFixed(6));
 return whole?Math.ceil(rounded):rounded;
}
export function guestAmount(ingredient:GuestIngredient,factor:number){
 return roundAmount(ingredient.amount*factor,ingredient.whole);
}
export function guestMealAmount(data:GuestData,meal:GuestMeal,ingredient:GuestIngredient){
 const amount=data.people.filter(person=>data.selected.includes(person.id)).reduce((total,person)=>{
  const override=person.overrides?.find(item=>item.meal_id===meal.id&&item.ingredient_id===ingredient.id);
  return total+(override?.amount??ingredient.amount*person.factor);
 },0);
 return roundAmount(amount,ingredient.whole);
}
// Keep overrides attached to stable ingredient IDs and adjust compatible units.
// Deleted ingredients and incompatible unit changes remove their exceptions.
export function peopleForMeals(people:GuestPerson[],oldMeals:GuestMeal[],newMeals:GuestMeal[]):GuestPerson[]{
 return people.map(person=>({...person,overrides:(person.overrides??[]).flatMap(override=>{
  const ingredient=newMeals.find(meal=>meal.id===override.meal_id)?.ingredients.find(item=>item.id===override.ingredient_id);
  if(!ingredient)return [];
  const previous=oldMeals.find(meal=>meal.id===override.meal_id)?.ingredients.find(item=>item.id===override.ingredient_id);
  if(!previous||previous.unit===ingredient.unit)return [override];
  const units:Record<string,{group:string;scale:number}>={g:{group:'weight',scale:1},kg:{group:'weight',scale:1000},ml:{group:'volume',scale:1},l:{group:'volume',scale:1000}};
  const from=units[previous.unit.trim().toLowerCase()],to=units[ingredient.unit.trim().toLowerCase()];
  if(from&&to&&from.group===to.group){
   const amount=Number((override.amount*from.scale/to.scale).toFixed(6));
   return [{...override,amount}];
  }
  if(previous.unit.trim().toLowerCase()===ingredient.unit.trim().toLowerCase()||(wholeUnit(previous.unit)&&wholeUnit(ingredient.unit)))return [override];
  return [];
 })}));
}
export function wholeUnit(unit:string){return ['stück','stk','stk.','st.','st','ei','eier','brötchen'].includes(unit.trim().toLocaleLowerCase('de-DE'));}
