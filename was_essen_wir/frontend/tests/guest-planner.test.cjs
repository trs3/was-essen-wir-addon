const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
require.extensions['.tsx']=(module,filename)=>{
 const {outputText}=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});
 module._compile(outputText,filename);
};
require.extensions['.ts']=require.extensions['.tsx'];
const {GuestPlanner}=require('../src/GuestPlanner.tsx');
function elements(tree,predicate){
 if(!tree||typeof tree!=='object')return [];
 if(Array.isArray(tree))return tree.flatMap(t=>elements(t,predicate));
 return [...(predicate(tree)?[tree]:[]),...elements(tree.props?.children,predicate)];
}
const by=(tree,type)=>elements(tree,e=>e.type===type);
const button=(tree,label)=>elements(tree,e=>e.type==='button'&&(e.props.children===label||e.props['aria-label']===label))[0];
async function scenario(check){
 const originalState=React.useState,originalEffect=React.useEffect;
 let states=[],index=0;
 const data={people:[{id:'a',name:'Alex',factor:1.5},{id:'b',name:'Kim',factor:0.75}],meals:[{id:'breakfast',name:'Frühstück',ingredients:[{id:'rolls',name:'Brötchen',amount:2,unit:'Stück',whole:true}]}],selected:['a'],revision:4};
 states[0]=data;
 React.useState=initial=>{const i=index++;if(!(i in states))states[i]=initial;return [states[i],next=>{states[i]=typeof next==='function'?next(states[i]):next;}];};
 React.useEffect=()=>{};
 const calls=[];
 const props={revision:1,onSaved:async()=>{},request:async(path,method,body)=>{calls.push({path,method,body});return {...body,revision:body.revision+1};}};
 const render=()=>{index=0;return GuestPlanner(props);};
 try{await check({render,calls,states,data});}
 finally{React.useState=originalState;React.useEffect=originalEffect;}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('all people are toggle buttons at the table, without dragging or avatars',async()=>scenario(async({render})=>{
 const tree=render();
 const table=elements(tree,e=>e.props?.['aria-label']==='Anwesende Personen')[0];
 const people=elements(table,e=>e.type==='button'&&e.props.className==='guest-person');
 assert.equal(people.length,2);
 assert.equal(button(table,'Alex').props['aria-pressed'],true);
 assert.equal(button(table,'Kim').props['aria-pressed'],false);
 assert.equal(elements(tree,e=>e.props?.draggable||e.props?.onDrop||e.props?.onDragStart).length,0);
 const html=renderToStaticMarkup(table);
 assert.doesNotMatch(html,/guest-avatar|EURE RUNDE|ziehen|>＋|>×/);
}));

test('tapping adds and removes guests with the same calculated quantities',async()=>scenario(async({render,calls})=>{
 button(render(),'Kim').props.onClick();await flush();
 const html=renderToStaticMarkup(render());
 assert.match(html,/2 Personen · 2,25 Portionen/);
 assert.match(html,/5 Stück/);
 button(render(),'Alex').props.onClick();await flush();
 assert.deepEqual(calls[1].body.selected,['b']);
 assert.match(renderToStaticMarkup(render()),/2 Stück/);
}));

test('person form saves the chosen factor and preserves the editing revision',async()=>scenario(async({render,calls,states})=>{
 button(render(),'Person hinzufügen').props.onClick();
 let tree=render(),editor=elements(tree,e=>e.props?.className==='card guest-editor')[0];
 by(editor,'input')[0].props.onChange({target:{value:'Sam'}});
 editor=elements(render(),e=>e.props?.className==='card guest-editor')[0];
 by(editor,'input')[1].props.onChange({target:{valueAsNumber:0.5}});
 states[0]={...states[0],revision:5}; // Another device changed the dataset while editing.
 editor=elements(render(),e=>e.props?.className==='card guest-editor')[0];
 await by(editor,'form')[0].props.onSubmit({preventDefault(){}});
 assert.equal(calls[0].body.people.at(-1).name,'Sam');
 assert.equal(calls[0].body.people.at(-1).factor,0.5);
 assert.equal(calls[0].body.revision,4);
}));

test('meal form accepts ingredient quantities, suggests rounding by unit and allows overriding it',async()=>scenario(async({render,calls})=>{
 button(render(),'＋ Gericht').props.onClick();
 const editor=()=>elements(render(),e=>e.props?.className==='card guest-editor')[0];
 by(editor(),'input')[0].props.onChange({target:{value:'Spaghetti'}});
 by(editor(),'input')[1].props.onChange({target:{value:'Nudeln'}});
 by(editor(),'input')[2].props.onChange({target:{valueAsNumber:125}});
 by(editor(),'select')[0].props.onChange({target:{value:'g'}});
 assert.equal(by(editor(),'input')[3].props.checked,false);
 by(editor(),'input')[3].props.onChange({target:{checked:true}});
 assert.equal(by(editor(),'input')[3].props.checked,true);
 by(editor(),'input')[3].props.onChange({target:{checked:false}});
 await by(editor(),'form')[0].props.onSubmit({preventDefault(){}});
 const meal=calls[0].body.meals.at(-1);
 assert.equal(meal.name,'Spaghetti');
 assert.ok(meal.ingredients[0].id);
 assert.deepEqual(meal.ingredients,[{id:meal.ingredients[0].id,name:'Nudeln',amount:125,unit:'g',whole:false}]);
}));


test('editing a piece ingredient exposes all units and saves a switch to grams',async()=>scenario(async({render,calls})=>{
 button(render(),'Frühstück bearbeiten').props.onClick();
 const editor=()=>elements(render(),e=>e.props?.className==='card guest-editor')[0];
 const select=by(editor(),'select')[0];
 assert.equal(select.props.value,'Stück');
 assert.deepEqual(by(select,'option').map(option=>option.props.value),['Stück','g','kg','ml','l']);
 select.props.onChange({target:{value:'g'}});
 assert.equal(by(editor(),'select')[0].props.value,'g');
 assert.equal(by(editor(),'input')[3].props.checked,false);
 by(editor(),'input')[2].props.onChange({target:{valueAsNumber:200}});
 await by(editor(),'form')[0].props.onSubmit({preventDefault(){}});
 assert.deepEqual(calls[0].body.meals[0].ingredients,[{id:'rolls',name:'Brötchen',amount:200,unit:'g',whole:false}]);
 button(render(),'Frühstück bearbeiten').props.onClick();
 by(editor(),'select')[0].props.onChange({target:{value:'Stück'}});
 assert.equal(by(editor(),'input')[3].props.checked,true);
}));

test('editing keeps existing custom units selectable alongside the standard units',async()=>scenario(async({render,states})=>{
 states[0].meals[0].ingredients[0].unit='Packung';
 button(render(),'Frühstück bearbeiten').props.onClick();
 const editor=elements(render(),e=>e.props?.className==='card guest-editor')[0];
 const select=by(editor,'select')[0];
 assert.equal(select.props.value,'Packung');
 assert.deepEqual(by(select,'option').map(option=>option.props.value),['Packung','Stück','g','kg','ml','l']);
}));

const {GuestOverrides}=require('../src/GuestOverrides.tsx');
test('individual amounts can target eggs, accept zero, prevent duplicates and return to the factor',()=>{
 let person={id:'child',name:'Kim',factor:0.5};
 const meals=[{id:'breakfast',name:'Frühstück',ingredients:[{id:'rolls',name:'Brötchen',amount:2,unit:'Stück',whole:true},{id:'eggs',name:'Eier',amount:1,unit:'Stück',whole:true}]}];
 const render=()=>GuestOverrides({person,meals,onChange:next=>person=next});
 button(render(),'＋ Individuelle Menge').props.onClick();
 assert.equal(person.overrides[0].ingredient_id,'rolls');
 const choice=by(render(),'select')[0];
 choice.props.onChange({target:{value:JSON.stringify(['breakfast','eggs'])}});
 assert.deepEqual(person.overrides,[{meal_id:'breakfast',ingredient_id:'eggs',amount:1}]);
 assert.match(renderToStaticMarkup(render()),/Feste Menge \(Stück\)/);
 by(render(),'input')[0].props.onChange({target:{valueAsNumber:0}});
 assert.equal(person.overrides[0].amount,0);
 button(render(),'＋ Individuelle Menge').props.onClick();
 assert.equal(person.overrides.length,2);
 assert.equal(button(render(),'＋ Individuelle Menge').props.disabled,true);
 assert.deepEqual(by(by(render(),'select')[0],'option').map(option=>option.props.value),[JSON.stringify(['breakfast','eggs'])]);
 button(render(),'Individuelle Menge 1 entfernen').props.onClick();
 assert.equal(person.overrides.length,1);
 button(render(),'Individuelle Menge 1 entfernen').props.onClick();
 assert.deepEqual(person.overrides,[]);
 assert.equal(person.factor,0.5);
});

test('person form saves ingredient exceptions with its factor and updates the totals',async()=>scenario(async({render,calls,states})=>{
 button(render(),'Kim bearbeiten').props.onClick();
 let editor=elements(render(),e=>e.props?.className==='card guest-editor')[0];
 let component=elements(editor,e=>e.type===GuestOverrides)[0];
 component.props.onChange({...component.props.person,overrides:[{meal_id:'breakfast',ingredient_id:'rolls',amount:0}]});
 editor=elements(render(),e=>e.props?.className==='card guest-editor')[0];
 await by(editor,'form')[0].props.onSubmit({preventDefault(){}});
 const kim=calls[0].body.people.find(person=>person.id==='b');
 assert.equal(kim.factor,0.75);
 assert.deepEqual(kim.overrides,[{meal_id:'breakfast',ingredient_id:'rolls',amount:0}]);
 states[0]={...states[0],selected:['b']};
 assert.match(renderToStaticMarkup(render()),/0 Stück/);
}));

test('removing an ingredient also removes its individual amounts when the meal is saved',async()=>scenario(async({render,states,calls})=>{
 states[0].meals[0].ingredients.push({id:'eggs',name:'Eier',amount:1,unit:'Stück',whole:true});
 states[0].people[1].overrides=[{meal_id:'breakfast',ingredient_id:'rolls',amount:1},{meal_id:'breakfast',ingredient_id:'eggs',amount:1}];
 button(render(),'Frühstück bearbeiten').props.onClick();
 const editor=()=>elements(render(),e=>e.props?.className==='card guest-editor')[0];
 button(editor(),'Zutat 1 entfernen').props.onClick();
 await by(editor(),'form')[0].props.onSubmit({preventDefault(){}});
 assert.deepEqual(calls[0].body.people[1].overrides,[{meal_id:'breakfast',ingredient_id:'eggs',amount:1}]);
}));


test('meal deletion is available only in the editor for an existing meal',async()=>scenario(async({render})=>{
 const deletionButtons=tree=>elements(tree,e=>e.type==='button'&&e.props['aria-label']?.startsWith('Gericht ')&&e.props['aria-label']?.endsWith(' löschen'));
 assert.equal(deletionButtons(render()).length,0);
 button(render(),'＋ Gericht').props.onClick();
 assert.equal(deletionButtons(render()).length,0);
 button(render(),'Abbrechen').props.onClick();
 button(render(),'Frühstück bearbeiten').props.onClick();
 const deletion=deletionButtons(render());
 assert.equal(deletion.length,1);
 assert.equal(deletion[0].props.type,'button');
 assert.equal(deletion[0].props['aria-label'],'Gericht Frühstück löschen');
}));

test('deleting from the editor confirms, cleans individual amounts and keeps the editor revision',async()=>scenario(async({render,states,calls})=>{
 states[0].people[1].overrides=[{meal_id:'breakfast',ingredient_id:'rolls',amount:1}];
 button(render(),'Frühstück bearbeiten').props.onClick();
 states[0]={...states[0],revision:5};
 const original=global.confirm;
 try{
  global.confirm=()=>false;
  await button(render(),'Gericht Frühstück löschen').props.onClick();
  assert.equal(calls.length,0);
  global.confirm=()=>true;
  await button(render(),'Gericht Frühstück löschen').props.onClick();
  assert.equal(calls[0].body.revision,4);
  assert.deepEqual(calls[0].body.meals,[]);
  assert.deepEqual(calls[0].body.people[1].overrides,[]);
  assert.equal(elements(render(),e=>e.props?.className==='card guest-editor').length,0);
 }finally{global.confirm=original;}
}));

test('people can be added from management even when no people exist',async()=>scenario(async({render,states})=>{
 states[0]={...states[0],people:[],selected:[]};
 const tree=render();
 const manage=by(tree,'details').find(entry=>renderToStaticMarkup(entry).includes('Personen verwalten'));
 assert.ok(button(manage,'Person hinzufügen'));
 assert.equal(button(elements(tree,e=>e.props?.['aria-label']==='Anwesende Personen')[0],'Person hinzufügen'),undefined);
 button(manage,'Person hinzufügen').props.onClick();
 assert.equal(elements(by(render(),'details')[0],e=>e.props?.className==='card guest-editor').length,1);
}));

test('moving people updates both lists and preserves the selection and amounts',async()=>scenario(async({render,calls,data})=>{
 assert.equal(button(render(),'Alex nach oben').props.disabled,true);
 assert.equal(button(render(),'Kim nach unten').props.disabled,true);
 button(render(),'Kim nach oben').props.onClick();await flush();
 assert.deepEqual(calls[0].body,{...data,people:[data.people[1],data.people[0]]});
 const tableNames=()=>elements(render(),e=>e.props?.className==='guest-person').map(e=>e.props['aria-label']);
 assert.deepEqual(tableNames(),['Kim','Alex']);
 assert.equal(button(render(),'Kim nach oben').props.disabled,true);
 button(render(),'Kim nach unten').props.onClick();await flush();
 assert.deepEqual(tableNames(),['Alex','Kim']);
}));

test('alphabetical ordering survives editing a person',async()=>scenario(async({render,states})=>{
 const names=()=>states[0].people.map(p=>p.name);
 button(render(),'Z–A').props.onClick();await flush();
 assert.deepEqual(names(),['Kim','Alex']);
 button(render(),'Kim bearbeiten').props.onClick();
 assert.equal(button(render(),'A–Z').props.disabled,true);
 const editor=elements(render(),e=>e.props?.className==='card guest-editor')[0];
 await by(editor,'form')[0].props.onSubmit({preventDefault(){}});
 assert.deepEqual(names(),['Kim','Alex']);
 button(render(),'A–Z').props.onClick();await flush();
 assert.deepEqual(names(),['Alex','Kim']);
}));
