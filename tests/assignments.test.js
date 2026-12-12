import test from 'node:test';
import assert from 'node:assert/strict';
import {CombatBar} from '../scripts/bar.js';
import {addGroup} from '../scripts/groups.js';
import {defaultLayout, matchesItem, normalizeLayout} from '../scripts/model.js';
import {editLayout,layout,equipLoadout} from '../scripts/state.js';
import {addSheetOption,placeSheetItem} from '../scripts/sheet.js';
import {canDrop,resolveMacro,runMacro} from '../scripts/assignments.js';

function fixture(t) {
  const saved={layout:defaultLayout(['custom-kit'])};
  saved.layout.locked=true;
  const items=new Map();
  const actor={uuid:'Actor.hero',type:'character',isOwner:true,items,
    getFlag:(_,key)=>saved[key],setFlag:async(_,key,value)=>saved[key]=structuredClone(value)};
  const ctx={actor,document:actor,token:{uuid:'Token.hero',actorLink:true,object:{id:'hero'}}};
  const macro={documentName:'Macro',uuid:'Macro.demo',name:'Show <Stats>',img:'stats.svg',canExecute:true,execute:t.mock.fn()};
  const docs=new Map([[macro.uuid,macro]]);
  for (const type of ['spell','weapon','feat','loot','equipment','class']) {
    const item={actor,type,id:type,uuid:actor.uuid+'.Item.'+type,name:type,documentName:'Item',system:{activities:[]}};
    items.set(type,item);docs.set(item.uuid,item);
  }
  const settings={defaultSections:[{id:'custom-kit',name:'Kit'}],allowAnySlot:false};
  const globals={
    game:{macros:new Map([['demo',macro]]),settings:{get:(_,key)=>settings[key]}},
    foundry:{documents:{ChatMessage:{implementation:{getSpeaker:({token})=>({token:token.id})}}}},
    fromUuid:async uuid=>docs.get(uuid),
    ui:{notifications:{info:t.mock.fn(),warn:t.mock.fn(),error:t.mock.fn()}}
  };
  for (const [key,value] of Object.entries(globals)) {
    const old=globalThis[key];globalThis[key]=value;
    t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old;});
  }
  const bar=new CombatBar(),button={dataset:{slot:'features:0'},classList:{remove(){}}};
  bar.hover=()=>{};
  bar.root={querySelectorAll:s=>s==='[data-slot]'?[button]:[],querySelector:()=>({})};
  bar.bind(ctx,saved.layout);
  return {actor,ctx,bar,button,macro,settings,items,saved};
}
const drag=(type,uuid)=>({preventDefault(){},stopPropagation(){},dataTransfer:{getData:()=>JSON.stringify({type,uuid})}});
const slot=(slot,loadoutIndex=0)=>({dataset:{slot,loadoutIndex}});

test('macro drops store only a UUID and execute with the displayed actor, token and speaker',async t=>{
  const {ctx,bar,button,macro}=fixture(t);
  const event=drag('Macro',macro.uuid);
  const pending=button.ondrop(event);
  event.dataTransfer.getData=()=>''; // the browser clears it after synchronous dispatch
  await pending;
  assert.equal(normalizeLayout(layout(ctx)).pages[0].features[0],macro.uuid);
  const html=bar.slot(ctx,macro.uuid,{section:'features',index:0});
  assert.match(html,/data-macro="Macro.demo"/);assert.match(html,/Show &lt;Stats&gt;/);
  button.dataset.macro=macro.uuid;
  await button.onclick(event);
  assert.deepEqual(macro.execute.mock.calls[0].arguments,[{actor:ctx.actor,token:ctx.token.object,speaker:{token:'hero'},event}]);
  bar.editor.active=true;bar.editor.toggle=t.mock.fn();
  await button.onclick(event);assert.equal(macro.execute.mock.callCount(),1);
  assert.equal(bar.editor.toggle.mock.callCount(),1);
});

test('permission is checked at assignment and again at use, missing macros remain replaceable',async t=>{
  const {ctx,bar,macro}=fixture(t);
  macro.canExecute=false;
  await assert.rejects(resolveMacro(macro.uuid),/permission/);
  await assert.rejects(runMacro(ctx,macro.uuid),/permission/);
  await assert.rejects(resolveMacro('Actor.hero.Item.spell'),/Foundry macro/);
  assert.equal(macro.execute.mock.callCount(),0);
  game.macros.clear();
  assert.match(bar.slot(ctx,macro.uuid,{section:'items',index:0}),/Missing Macro/);
});

test('macros fit every grid and hand without equipping or unequipping anything',async t=>{
  const {ctx,bar,macro,items}=fixture(t);
  for(const key of ['features','spells','items','custom-kit','melee','ranged']){
    await bar.assignItem(ctx,slot(key+':0'),macro.uuid);
    const d=layout(ctx);
    assert.equal((d.pages[0][key]??d.weapons[key][0])[0],macro.uuid);
  }
  assert.equal(layout(ctx).activeLoadout,null);
  await bar.assignItem(ctx,slot('melee:1'),macro.uuid,{owner:ctx.document.uuid,page:0,slot:'features:0'});
  const d=layout(ctx);
  d.weapons.ranged[1]=['spell','equipment'];
  await equipLoadout(ctx,d,'ranged',1);
  assert.equal(items.get('equipment').system.equipped,undefined);
});

test('personal drop override affects swaps and groups without changing picker filters',async t=>{
  const {ctx,button,bar,items,settings,macro}=fixture(t);
  const spell=items.get('spell');
  await assert.rejects(bar.assignItem(ctx,button,spell.id),/does not fit/);
  settings.allowAnySlot=true;
  await button.ondrop(drag('Item',spell.uuid));
  assert.equal(layout(ctx).pages[0].features[0],spell.id);
  assert.equal(matchesItem(spell,'features'),false);
  assert.equal(canDrop(ctx,'class','items'),false);
  await bar.assignItem(ctx,slot('melee:0'),'spell');
  await bar.assignItem(ctx,slot('items:0'),'loot');
  await bar.assignItem(ctx,slot('items:0'),'spell',{owner:ctx.document.uuid,page:0,slot:'features:0'});
  assert.equal(layout(ctx).pages[0].features[0],'loot');
  await bar.assignItem(ctx,slot('features:1'),macro.uuid);
  const ref={section:'features',index:0};
  await editLayout(ctx,d=>addGroup(d,[ref,{...ref,index:1}],'Mixed','group'));
  const target={anchor:ref,destination:{section:'spells',index:0}};
  settings.allowAnySlot=false;
  await assert.rejects(bar.editor.transfer(ctx,[ref],target),/do not fit/);
  settings.allowAnySlot=true;
  await bar.editor.transfer(ctx,[ref],target);
  assert.deepEqual(layout(ctx).pages[0].spells.slice(0,2),['loot',macro.uuid]);
  settings.allowAnySlot=false;
  await bar.editor.transfer(ctx,[target.destination],{page:1});
  assert.deepEqual(layout(ctx).pages[1].spells.slice(0,2),['loot',macro.uuid]);
});

test('sheet menu targets the sheet owner, skips reserved and clipped cells, and never overwrites',async t=>{
  const {ctx,items,saved}=fixture(t);
  const d=saved.layout;d.widths['custom-kit']=0;d.widths.items=42;
  d.pages[0].items[0]='spell';
  addGroup(d,[{section:'items',index:12}],'Reserved','reserved');
  const options=[];
  addSheetOption(items.get('loot'),options,{actor:{uuid:'Actor.other'}});
  assert.equal(options[0].name,'Send to Combat Bar');
  await options[0].callback();
  assert.equal(layout(ctx).page,1);assert.equal(layout(ctx).pages[1].items[0],'loot');
  assert.equal(layout(ctx).pages[0].items[0],'spell');assert.equal(layout(ctx).pages[0].items[12],null);
  const full=layout(ctx);full.widths.items=0;
  assert.throws(()=>placeSheetItem(ctx,full,items.get('loot')),/No free matching/);
  ctx.actor.isOwner=false;
  addSheetOption(items.get('loot'),options,ctx);
  assert.equal(options.length,1);
});

test('v14 sheet action maps the represented actor item to the selected creature override',async t=>{
  const {ctx,items,actor}=fixture(t);
  game.release={generation:14};
  const tokenFlags={customBar:true};
  const token={uuid:'Token.clone',actorLink:false,baseActor:actor,getFlag:(_,key)=>tokenFlags[key],
    setFlag:async(_,key,v)=>tokenFlags[key]=v};
  const clone={...actor,uuid:'Token.clone.Actor.hero',items:new Map(),token};
  token.actor=clone;clone.items.set('feat',{...items.get('feat'),actor:clone});
  const options=[];
  addSheetOption(items.get('feat'),options,{actor:clone,token,document:token});
  assert.equal(options[0].label,'Send to Combat Bar');
  await options[0].onClick();
  assert.equal(tokenFlags.layout.pages[0].features[0],'feat');
  assert.equal(layout(ctx).pages[0].features[0],null);
});

test('sheet weapons go to matching loadouts and spells to the visible spell grid',t=>{
  const {ctx,items,saved}=fixture(t);
  const d=saved.layout;
  const weapon=items.get('weapon');weapon.system.type={value:'martialR'};
  placeSheetItem(ctx,d,weapon);assert.equal(d.weapons.ranged[0][0],'weapon');
  assert.equal(d.activeLoadout,null);
  ctx.actor.system={spells:{spell1:{max:1}}};
  placeSheetItem(ctx,d,items.get('spell'));assert.equal(d.pages[0].spells[0],'spell');
});

test('inactive rows stay stored but do not create buttons or prepare their item data',t=>{
  const {ctx,bar,saved,items}=fixture(t);
  const d=saved.layout;d.pages[0].items[24]='loot';
  const get=t.mock.method(items,'get');
  assert.equal(bar.section(ctx,d,'items').match(/data-slot=/g).length,8);
  assert.equal(get.mock.callCount(),0);
  d.rows=3;
  d.pages[0].items[11]='weapon';
  assert.doesNotMatch(bar.section(ctx,d,'items'),/data-item="weapon"/);
  assert.match(bar.gridSlots(ctx,d,'items','Items',12),/data-item="weapon"/);
  assert.match(bar.section(ctx,d,'items'),/data-item="loot"/);
});
