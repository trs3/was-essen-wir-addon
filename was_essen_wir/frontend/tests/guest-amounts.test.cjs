const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>{
 const {outputText}=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}});
 module._compile(outputText,filename);
};
const {guestFactor,guestAmount,guestMealAmount,peopleForMeals,wholeUnit}=require('../src/guestAmounts.ts');
const data={people:[{id:'a',factor:1.5},{id:'b',factor:0.75},{id:'c',factor:3}],selected:['a','b']};
test('only selected people contribute, and an empty table needs no ingredients',()=>{
 assert.equal(guestFactor(data),2.25);
 assert.equal(guestFactor({...data,selected:[]}),0);
 assert.equal(guestAmount({amount:2,whole:true},0),0);
});
test('breakfast rounds the combined amount up and pasta keeps its measured amount',()=>{
 const factor=guestFactor(data);
 assert.equal(guestAmount({amount:2,whole:true},factor),5);
 assert.equal(guestAmount({amount:1,whole:true},factor),3);
 assert.equal(guestAmount({amount:125,whole:false},factor),281.25);
 assert.equal(guestAmount({amount:0.125,whole:false},factor),0.28125);
});
test('rounding floating point noise does not buy an extra item',()=>{
 assert.equal(guestAmount({amount:10,whole:true},0.1+0.2),3);
 assert.equal(guestAmount({amount:1,whole:true},1.01),2);
});
test('piece units suggest whole items, weight and volume units keep decimals',()=>{
 for(const unit of ['Stück',' STK. ','Eier','Brötchen'])assert.equal(wholeUnit(unit),true);
 for(const unit of ['g','kg','ml','l'])assert.equal(wholeUnit(unit),false);
});


test('two children each get one egg while other ingredients still use their factors',()=>{
 const eggs={id:'eggs',name:'Eier',amount:1,unit:'Stück',whole:true};
 const rolls={id:'rolls',name:'Brötchen',amount:2,unit:'Stück',whole:true};
 const noodles={id:'noodles',name:'Nudeln',amount:125,unit:'g',whole:false};
 const breakfast={id:'breakfast',ingredients:[eggs,rolls]},pasta={id:'pasta',ingredients:[noodles]};
 const child=id=>({id,factor:0.5,overrides:[{meal_id:'breakfast',ingredient_id:'eggs',amount:1}]});
 const group={people:[child('a'),child('b'),{id:'adult',factor:1}],selected:['a','b','adult']};
 assert.equal(guestMealAmount(group,breakfast,eggs),3);
 assert.equal(guestMealAmount(group,breakfast,rolls),4);
 assert.equal(guestMealAmount(group,pasta,noodles),250);
 assert.equal(guestMealAmount({...group,selected:['a','b']},breakfast,eggs),2);
 assert.equal(guestMealAmount({...group,selected:[]},breakfast,eggs),0);
});

test('zero overrides, removing exceptions, measured decimals and rounding after summing',()=>{
 const ingredient={id:'i',amount:1,whole:true};const meal={id:'m',ingredients:[ingredient]};
 const person=(id,amount)=>({id,factor:0.5,overrides:[{meal_id:'m',ingredient_id:'i',amount}]});
 let group={people:[person('a',0),person('b',0)],selected:['a','b']};
 assert.equal(guestMealAmount(group,meal,ingredient),0);
 group.people[1].overrides=[];
 assert.equal(guestMealAmount(group,meal,ingredient),1);
 group.people=[person('a',0.1),person('b',0.2)];
 assert.equal(guestMealAmount(group,meal,ingredient),1);
 assert.equal(guestMealAmount(group,meal,{...ingredient,whole:false}),0.3);
});

test('exceptions survive renaming and reordering, convert matching units and clear removed ingredients',()=>{
 const original=[{id:'m',ingredients:[{id:'eggs',name:'Eier',unit:'Stück'},{id:'rice',name:'Reis',unit:'g'}]}];
 const people=[{id:'child',factor:0.5,overrides:[{meal_id:'m',ingredient_id:'eggs',amount:1},{meal_id:'m',ingredient_id:'rice',amount:50}]}];
 const next=[{id:'m',ingredients:[{id:'rice',name:'Basmati',unit:'kg'},{id:'eggs',name:'Bio-Eier',unit:'Stück'}]}];
 const converted=peopleForMeals(people,original,next);
 assert.equal(converted[0].overrides[0].amount,1);
 assert.equal(converted[0].overrides[1].amount,0.05);
 assert.equal(people[0].overrides[1].amount,50);
 assert.deepEqual(peopleForMeals(converted,next,[])[0].overrides,[]);
 assert.deepEqual(peopleForMeals(people,original,[{id:'m',ingredients:[{id:'eggs',unit:'g'}]}])[0].overrides,[]);
});
