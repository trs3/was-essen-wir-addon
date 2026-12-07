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
const {DishList}=require('../src/DishList.tsx');
const pasta={id:1,name:'Spaghetti',category:'Nudelgerichte',active:true,favorite:true,effort:'normal',frequency_factor:1.5,tags:['vegetarisch'],note:'Sauce langsam köcheln.',ingredients:[{name:'Nudeln',amount:250.5,unit:'g'}],last_cooked:'2026-12-01',days_since_cooked:5,cooked_count:3,version:7};
function elements(tree,predicate){
 if(!tree||typeof tree!=='object')return [];
 if(Array.isArray(tree))return tree.flatMap(item=>elements(item,predicate));
 return [...(predicate(tree)?[tree]:[]),...elements(tree.props?.children,predicate)];
}
test('dish rows show cooking history beside the name and editing without tags or accordion controls',()=>{
 const tree=DishList({dishes:[pasta,{...pasta,id:2,name:'Suppe',favorite:false}],onEdit(){}});
 const entries=elements(tree,item=>item.type==='article');
 assert.equal(entries.length,2);
 assert.equal(elements(tree,item=>['details','summary'].includes(item.type)).length,0);
 assert.equal(elements(tree,item=>item.props?.hidden||item.props?.['aria-hidden']===true&&item.type!=='svg').length,0);
 for(const entry of entries){
  assert.equal(elements(entry,item=>item.type==='button').length,1);
  assert.equal(elements(entry,item=>item.props?.className==='dish-list-meta').length,0);
  assert.ok(React.Children.toArray(entry.props.children).some(item=>item.props?.className==='dish-list-history'));
  assert.equal(elements(entry,item=>item.props?.className==='dish-list-history').length,1);
 }
 const full=renderToStaticMarkup(tree);
 assert.match(full,/Sauce langsam köcheln/);
 assert.doesNotMatch(full,/250,5 g|<h4>Zutaten/);
 assert.doesNotMatch(full,/vegetarisch|Etwas häufiger gewünscht|Nudelgerichte|effort-badge/);
 assert.match(full,/zuletzt vor 5 Tagen/);
 assert.match(full,/aria-label="3 Mal gekocht"/);
 assert.match(full,/>3×</);
 assert.equal(elements(tree,item=>item.props?.name==='pot').length,2);
});
test('the edit action passes the complete original dish, including its version',()=>{
 const calls=[];
 const tree=DishList({dishes:[pasta],onEdit:dish=>calls.push(dish)});
 const edit=elements(tree,item=>item.type==='button')[0];
 assert.equal(edit.props['aria-label'],'Spaghetti bearbeiten');
 edit.props.onClick();
 assert.equal(calls[0],pasta);
 assert.equal(calls[0].version,7);
});
test('inactive dishes remain identified and empty optional details are omitted',()=>{
 const tree=DishList({dishes:[{...pasta,active:false,favorite:false,note:'',ingredients:[],tags:[],cooked_count:0,last_cooked:null}],onEdit(){}});
 const html=renderToStaticMarkup(tree);
 assert.match(html,/Inaktiv/);
 assert.match(html,/noch nie gekocht/);
 assert.doesNotMatch(html,/Notiz &amp; Zubereitung|<h4>Zutaten/);
 assert.equal(DishList({dishes:[],onEdit(){}}),null);
});

test('cooking history uses singular for one day',()=>{
 const html=renderToStaticMarkup(DishList({dishes:[{...pasta,days_since_cooked:1,cooked_count:1}],onEdit(){}}));
 assert.match(html,/>1×</);
 assert.match(html,/zuletzt vor 1 Tag</);
});

test('ingredients alone do not add details to the list',()=>{
 const tree=DishList({dishes:[{...pasta,note:''}],onEdit(){}});
 assert.equal(elements(tree,item=>item.props?.className==='dish-list-body').length,0);
 assert.doesNotMatch(renderToStaticMarkup(tree),/Nudeln|250,5/);
});
