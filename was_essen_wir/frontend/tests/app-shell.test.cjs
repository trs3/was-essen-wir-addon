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
const {AppShell,Brand}=require('../src/AppShell.tsx');
function elements(tree,predicate){
 if(!tree||typeof tree!=='object')return [];
 if(Array.isArray(tree))return tree.flatMap(item=>elements(item,predicate));
 return [...(predicate(tree)?[tree]:[]),...elements(tree.props?.children,predicate)];
}
const props={tab:'Wochenplan',guestsEnabled:false,onNavigate(){},children:React.createElement('main',{id:'main-content'},'Inhalt')};
test('guests appear in both navigation surfaces only when the module is enabled',()=>{
 for(const guestsEnabled of [false,true]){
  const tree=AppShell({...props,guestsEnabled});
  const links=elements(tree,item=>item.type==='button'&&item.props['aria-label']==='Gäste & Mengen');
  assert.equal(links.length,guestsEnabled?2:0);
 }
});
test('desktop and mobile destinations navigate to the same view and mark the active page',()=>{
 const calls=[];
 const tree=AppShell({...props,guestsEnabled:true,tab:'Wochenplan',onNavigate:tab=>calls.push(tab)});
 const links=elements(tree,item=>item.type==='button'&&item.props['aria-label']==='Wochenplan');
 assert.equal(links.length,2);
 for(const link of links){assert.equal(link.props['aria-current'],'page');link.props.onClick();}
 assert.deepEqual(calls,['Wochenplan','Wochenplan']);
 const html=renderToStaticMarkup(tree);
 assert.match(html,/href="#main-content"/);
 assert.match(html,/class="mobile-nav-label">Plan</);
 assert.match(html,/id="main-content"/);
});
test('settings remain reachable from the sidebar and the mobile header',()=>{
 const calls=[];
 const tree=AppShell({...props,tab:'Einstellungen',onNavigate:tab=>calls.push(tab)});
 const links=elements(tree,item=>item.type==='button'&&(item.props['aria-label']==='Einstellungen'||item.props.children?.includes?.('Einstellungen')));
 assert.equal(links.length,2);
 for(const link of links){assert.equal(link.props['aria-current'],'page');link.props.onClick();}
 assert.deepEqual(calls,['Einstellungen','Einstellungen']);
});


test('today has no navigation destination and both brand links open the week',()=>{
 const calls=[];
 const tree=AppShell({...props,onNavigate:tab=>calls.push(tab)});
 assert.equal(elements(tree,item=>item.type==='button'&&item.props['aria-label']==='Heute').length,0);
 const brands=elements(tree,item=>item.type===Brand);
 assert.equal(brands.length,2);
 for(const brand of brands)brand.props.onHome();
 assert.deepEqual(calls,['Wochenplan','Wochenplan']);
});
test('brand links can also reset the selected date range through the home handler',()=>{
 let count=0;
 const tree=AppShell({...props,onHome:()=>count++});
 for(const brand of elements(tree,item=>item.type===Brand))brand.props.onHome();
 assert.equal(count,2);
});

test('only Historie shows the count in both menus and hides zero',()=>{
 for(const overdueCount of [0,1,12]){
  const tree=AppShell({...props,overdueCount,tab:'Historie'});
  const badges=elements(tree,item=>item.props?.className==='nav-count');
  assert.deepEqual(badges.map(item=>item.props.children),overdueCount?[overdueCount,overdueCount]:[]);
  const active=elements(tree,item=>item.props?.['aria-current']==='page');
  for(const button of active)assert.equal(elements(button,item=>item.props?.className==='nav-count').length,overdueCount?1:0);
 }
});
