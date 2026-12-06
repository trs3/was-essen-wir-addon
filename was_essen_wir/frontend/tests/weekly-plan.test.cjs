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
const {WeeklyPlan}=require('../src/WeeklyPlan.tsx');
const dish={id:1,name:'Pasta',category:'Nudelgerichte',active:true,note:'Sauce langsam köcheln.',ingredients:[{name:'Nudeln',amount:250,unit:'g'}],last_cooked:null,days_since_cooked:null};
const props={today:'2026-12-06',start:'2026-12-06',days:7,dishes:[dish],plans:[{day:'2026-12-06',dish_id:1,status:'suggested'},{day:'2026-12-07',dish_id:1,status:'confirmed'}],history:[],busy:false,suggestionNotice:null,onReplace(){},onChoose(){},onConfirm(){},onCook(){},onChooseCooking(){},onAddDish(){}};
function elements(tree,predicate){
 if(!tree||typeof tree!=='object')return [];
 if(Array.isArray(tree))return tree.flatMap(item=>elements(item,predicate));
 return [...(predicate(tree)?[tree]:[]),...elements(tree.props?.children,predicate)];
}
const button=(tree,label)=>elements(tree,item=>item.type==='button'&&(item.props.children===label||item.props['aria-label']===label))[0];
const cards=tree=>elements(tree,item=>item.type==='section');
const today=tree=>cards(tree).find(card=>card.props['aria-label']==='Heute im Wochenplan');

test('renders seven chronological days with one prominent today card and its recipe',()=>{
 const tree=WeeklyPlan(props),html=renderToStaticMarkup(tree);
 assert.equal(cards(tree).length,7);
 assert.equal(elements(tree,item=>item.props?.['aria-label']==='Heute im Wochenplan').length,1);
 assert.match(html,/aria-current="date"/);
 const current=renderToStaticMarkup(today(tree));
 assert.match(current,/Heute<\/span>/);
 assert.ok(current.indexOf('class="day-title"')<current.indexOf('class="current-day-heading"'));
 assert.doesNotMatch(current,/Anderes Gericht gekocht|＋ Neues Gericht/);
 assert.match(renderToStaticMarkup(today(tree)),/Sauce langsam köcheln/);
 assert.match(renderToStaticMarkup(today(tree)),/250 g/);
 assert.doesNotMatch(renderToStaticMarkup(cards(tree)[1]),/Sauce langsam köcheln/);
});
test('today actions use the correct date and dish; future meals cannot be marked cooked',()=>{
 const calls=[];
 const tree=WeeklyPlan({...props,onReplace:day=>calls.push(['replace',day]),onChoose:day=>calls.push(['choose',day]),onConfirm:day=>calls.push(['confirm',day]),onCook:(day,id)=>calls.push(['cook',day,id]),onChooseCooking:day=>calls.push(['other',day])});
 const current=today(tree);
 button(current,'6. Dezember: Neuer Vorschlag').props.onClick();
 button(current,'Selbst wählen').props.onClick();
 button(current,'6. Dezember: Einplanen').props.onClick();
 const cook=elements(current,item=>item.type==='button'&&item.props.className==='primary cook-button')[0];
 cook.props.onClick();
 assert.deepEqual(calls,[['replace',props.today],['choose',props.today],['confirm',props.today],['cook',props.today,1]]);
 assert.equal(elements(cards(tree)[1],item=>item.type==='button'&&item.props.children==='Gekocht!').length,0);
});
test('actual cooking takes precedence and retains a correction action for today',()=>{
 const tree=WeeklyPlan({...props,dishes:[dish,{...dish,id:2,name:'Suppe'}],history:[{day:props.today,dish_id:2}]});
 const current=today(tree),html=renderToStaticMarkup(current);
 assert.match(html,/<h3>Suppe<\/h3>/);
 assert.match(html,/✓ Gekocht/);
 assert.ok(button(current,'Gekochtes Gericht korrigieren'));
 assert.doesNotMatch(html,/Anderes Gericht gekocht|＋ Neues Gericht/);
 assert.equal(button(current,'Selbst wählen'),undefined);
 assert.equal(button(current,'6. Dezember: Neuer Vorschlag'),undefined);
});
test('an empty collection and missing quick dishes retain the daily setup actions',()=>{
 const calls=[];
 let current=today(WeeklyPlan({...props,dishes:[],plans:[],onAddDish:quick=>calls.push(quick)}));
 button(current,'Erstes Gericht hinzufügen').props.onClick();
 current=today(WeeklyPlan({...props,plans:[],suggestionNotice:'Es fehlen schnelle Gerichte.',onAddDish:quick=>calls.push(quick)}));
 assert.match(renderToStaticMarkup(current),/Es fehlen schnelle Gerichte/);
 button(current,'Schnelles Gericht hinzufügen').props.onClick();
 assert.deepEqual(calls,[false,true]);
});
test('today remains chronologically positioned when viewing an earlier range and is absent outside it',()=>{
 const tree=WeeklyPlan({...props,start:'2026-12-04'});
 assert.equal(cards(tree).indexOf(today(tree)),2);
 assert.equal(today(WeeklyPlan({...props,start:'2026-12-07'})),undefined);
 const free=today(WeeklyPlan({...props,plans:[{day:props.today,dish_id:null,status:'empty'}]}));
 assert.match(renderToStaticMarkup(free),/Freier Abend/);
 assert.equal(button(free,'Erstes Gericht hinzufügen'),undefined);
});
test('all daily action buttons are disabled while a save is pending',()=>{
 const current=today(WeeklyPlan({...props,busy:true}));
 for(const action of elements(current,item=>item.type==='button'))assert.equal(action.props.disabled,true);
});
