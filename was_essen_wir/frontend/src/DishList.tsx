import {Icon} from './Icon';

type ListedDish={
 id:number;name:string;category:string;effort:'quick'|'normal'|'elaborate';frequency_factor:number;
 tags:string[];ingredients:{name:string;amount:number;unit:string}[];note:string;favorite:boolean;active:boolean;
 last_cooked:string|null;days_since_cooked:number|null;cooked_count:number;
};
export function DishList<T extends ListedDish>({dishes,onEdit}:{dishes:T[];onEdit:(dish:T)=>void}){
 if(!dishes.length)return null;
 return <div className="dish-list">{dishes.map(dish=><article className={'dish-list-item'+(!dish.active?' dish-list-inactive':'')} key={dish.id}>
  <div className="dish-list-heading">
   <h3 className="dish-list-name" title={dish.name}>{dish.name}</h3>
   {!!dish.favorite&&<span className="dish-list-favorite" aria-label="Lieblingsgericht"><Icon name="heart" size={18}/></span>}
   {!dish.active&&<span className="inactive-badge">Inaktiv</span>}
  </div>
  <p className="dish-list-history" title={dish.last_cooked?`Zuletzt gekocht am ${new Date(dish.last_cooked+'T12:00:00').toLocaleDateString('de-DE')}`:undefined}>{dish.cooked_count}× gekocht · {dish.last_cooked?`zuletzt vor ${dish.days_since_cooked} ${dish.days_since_cooked===1?'Tag':'Tagen'}`:'noch nie gekocht'}</p>
  <button type="button" className="dish-list-edit" title="Gericht bearbeiten" aria-label={`${dish.name} bearbeiten`} onClick={()=>onEdit(dish)}><Icon name="pencil" size={20}/></button>
  {(dish.note.trim()||dish.ingredients.length>0)&&<div className="dish-list-body">
   <div className="dish-list-recipe">
    {dish.note.trim()&&<section><h4>Notiz & Zubereitung</h4><p className="pre">{dish.note}</p></section>}
    {dish.ingredients.length>0&&<section><h4>Zutaten</h4><ul>{dish.ingredients.map((ingredient,index)=><li key={index}><span>{ingredient.name}</span><span>{ingredient.amount.toLocaleString('de-DE')} {ingredient.unit}</span></li>)}</ul></section>}
   </div>
  </div>}
 </article>)}</div>;
}
