import {isMacro,macroSlot,runMacro,resolveMacro,canDrop,isGear,isLoadout} from './assignments.js';
import {canOverrideBar,hasCustomBar,droppedItem} from './layout-storage.js';
import {TokenControls,tokenName,renameFromBar} from './token-controls.js';
import {BarEditor} from './editor.js';
import {itemState} from './item-state.js';
import {ID,SECTIONS,SECTION_COLUMNS,MAX_ROWS,MAX_SECTION_WIDTH,PAGE_COUNT,resizeSections,isCustomSection,GENERICS,escapeHTML as esc,matchesItem,usesBadge} from "./model.js";
import {layout,editLayout,economy,actionCost,isTurn,equipLoadout,serial,setEconomy,changeSpellSlots,setCustomBar} from "./state.js";
import {classResources} from "./resources.js";
import {sectionName,visibleSectionOrder,editSection,hideSection} from './sections.js';
import {ActivityPopover,usableActivities,activityUses} from './activities.js';
import {resourceFrame} from "./resource-frame.js";
import {EffectsDock} from "./effects.js";
import {choose,pickItem,showPanel} from "./dialogs.js";
import {generic,requestGM,clearHidden} from "./actions.js";

const icon = (name,cls="") => `<img class="bg3-generic-icon ${cls}" src="modules/${ID}/assets/${name}.svg" alt="">`;
const label = value => game.i18n.localize(value?.label ?? value ?? "");
export class CombatBar {
  constructor(){this.ctx=null;this.macroMode=false;this.tooltipGeneration=0;this.busy=false;this.renderQueued=false;this.activities=new ActivityPopover(this);this.editor=new BarEditor(this);this.tokenControls=new TokenControls(this);}
  schedule(){if(this.resizing||this.renderQueued)return;this.renderQueued=true;requestAnimationFrame(()=>{this.renderQueued=false;if(!this.resizing)this.render();});}
  setContext(ctx){if(this.ctx?.token?.uuid!==ctx?.token?.uuid||this.ctx?.actor?.uuid!==ctx?.actor?.uuid||this.ctx?.document?.uuid!==ctx?.document?.uuid){this.cancelResize?.();this.hideTooltip();this.editor.reset();}this.ctx=ctx;this.schedule();}
  visible(){return this.ctx?.actor?.isOwner && ["character","npc"].includes(this.ctx.actor.type) && (game.combat?.started||game.settings.get(ID,"outsideCombat"));}
  applyScale(){if(this.root?.isConnected)this.root.style.setProperty('--bg3-scale',Math.min(game.settings.get(ID,'scale'),(innerWidth-130)/this.root.offsetWidth));}
  paintResources(){
    const resources=this.root?.querySelector('.bg3-resources');if(!resources)return;
    resources.querySelector('.bg3-resource-outline')?.remove();
    const upper=resources.querySelector('.bg3-class-resources'),tiered=!!resources.querySelector('.bg3-spell-resources .spell')&&!!upper;
    resources.insertAdjacentHTML('afterbegin',resourceFrame(resources.offsetWidth,resources.offsetHeight,tiered?upper.offsetWidth:0,tiered?upper.offsetHeight-2:0));
  }
  render(){
    const focusedName=document.activeElement?.matches?.('[data-token-name]')&&this.root?.contains(document.activeElement)?{value:document.activeElement.value,start:document.activeElement.selectionStart,end:document.activeElement.selectionEnd,token:this.root.dataset.tokenContext}:null;
    this.tokenControls.close();
    this.activities.close();this.editor.closeMenu();this.root?.remove();this.swap?.remove();this.hideTooltip();
    this.effectsDock=null;document.body.classList.remove('bg3-docked-effects');
    const visible=this.visible();if(!visible)this.editor.reset();document.body.classList.toggle("bg3-replaces-hotbar",!!visible&&!this.macroMode);
    if(!visible)return;
    if(this.macroMode){this.swap=document.createElement("button");this.swap.className="bg3-return";this.swap.title="Return to BG3 Combat Bar";this.swap.innerHTML=`${icon("swords")} Combat bar`;this.swap.onclick=()=>{this.macroMode=false;this.render();};document.body.append(this.swap);return;}
    const ctx=this.ctx,data=layout(ctx),actor=ctx.actor,hp=actor.system.attributes.hp,frac=Math.max(0,Math.min(1,(hp.value??0)/(hp.max||1)));
    this.editor.sync(ctx,data);
    const displayName=tokenName(ctx),pools=classResources(actor);
    const root=this.root=document.createElement("section");root.id="bg3-combat-bar";root.dataset.tokenContext=ctx.token?.uuid??'';root.setAttribute("aria-label",`BG3 Combat Bar: ${displayName}`);
    root.classList.toggle("is-locked",data.locked);root.style.setProperty("--bg3-scale",game.settings.get(ID,"scale"));
    root.style.setProperty("--rows",data.rows);root.style.setProperty("--offset-x",`${data.offset.x}px`);root.style.setProperty("--offset-y",`${data.offset.y}px`);
    root.innerHTML=`<div class="bg3-main"><div class="bg3-portrait-wrap"><div class="bg3-identity"><button class="bg3-drag-bar" data-command="move" aria-label="Drag Combat Bar" title="Drag Combat Bar">◆</button>${data.locked?`<span class="bg3-actor-name" title="${esc(displayName)}">${esc(displayName)}</span>`:`<input class="bg3-actor-name" data-token-name aria-label="Token Name" title="Edit Token Name" value="${esc(displayName)}" maxlength="128">`}</div><button class="bg3-portrait" data-command="sheet" title="Open Character Sheet" style="--hp:${frac*100}%;--damage:${(1-frac)*100}%"><img src="${esc(actor.img)}" alt="${esc(actor.name)}"><span class="bg3-health-fill"></span><span class="bg3-health">${hp.value??0}<small> / ${hp.max??0}</small></span>${hp.temp>0?`<span class="bg3-temp">+${hp.temp}</span>`:""}</button><button class="bg3-checks" data-command="checks" aria-label="Skills and Saving Throws" title="Skills and Saving Throws">${icon("d20")}</button>${this.tokenControls.buttons(ctx)}</div>
      ${this.weapons(ctx,data)}<div class="bg3-action-frame"><div class="bg3-resource-crown"><div class="bg3-resources" data-resource-drop>${this.resources(ctx,data,pools)}</div></div><div class="bg3-sections">${visibleSectionOrder(data,ctx).map(section=>this.section(ctx,data,section)).join("")}</div>
      <nav class="bg3-controls" aria-label="Bar controls"><div class="bg3-control-column"><small>Page</small><button data-command="next" aria-label="Next Page" title="Next Page">▴</button><span>${data.page+1}/${PAGE_COUNT}</span><button data-command="previous" aria-label="Previous Page" title="Previous Page">▾</button></div><div class="bg3-control-column"><small>Rows</small><button data-command="moreRows" aria-label="Add Row" title="Add Row" ${data.rows>=MAX_ROWS||data.locked?'disabled':''}>+</button><span>${data.rows}</span><button data-command="fewerRows" aria-label="Remove Row" title="Remove Row" ${data.rows<=2||data.locked?'disabled':''}>−</button></div>${data.locked?'':`<div class="bg3-preferences"><small>Preferences</small><button data-command="preferences" aria-label="Character Preferences" title="Character Preferences"><i class="fa-solid fa-gear"></i></button>${this.barSourceControl(ctx,data)}</div>`}<div class="bg3-control-bottom"><button class="bg3-mode-toggle" data-command="toggleMode" aria-label="${data.locked?"Switch to Build Mode":"Switch to Play Mode"}" title="${data.locked?"Switch to Build Mode":"Switch to Play Mode"}">${icon(data.locked?"build":"play")}</button><button data-command="macros" title="Show Foundry Macro Bar" aria-label="Show Foundry Macro Bar">▦</button></div></nav></div>
      <button class="bg3-end-turn ${isTurn(ctx)?"is-turn":""}" data-command="endTurn" ${isTurn(ctx)?"":"disabled"} aria-label="End Turn">${icon("hourglass")}<small>End Turn</small></button><button class="bg3-rest" data-command="rest" title="Short or Long Rest" aria-label="Rest">${icon("rest")}</button></div>`;
    document.body.append(root);this.bind(ctx,data,pools);
    root.querySelectorAll('[data-section]').forEach(section=>this.editor.decorate(ctx,data,section));this.editor.paint();this.paintResources();this.applyScale();
    if(focusedName&&focusedName.token===ctx.token?.uuid&&!data.locked){const input=root.querySelector('[data-token-name]');if(input){input.value=focusedName.value;input.focus();input.setSelectionRange(focusedName.start,focusedName.end);}}
    this.effectsDock=new EffectsDock(this,ctx);this.effectsDock.render().catch(error=>console.error(`${ID} | effects`,error));
  }
  barSourceControl(ctx,data=layout(ctx)){
    if(!canOverrideBar(ctx)||data.locked)return '';
    const custom=hasCustomBar(ctx),saved=!!ctx.token.getFlag(ID,'layout');
    return `<button data-command="customBar" aria-label="${custom?'Use Shared Bar':'Customize This Token'}" title="${custom?'Use Shared Bar':saved?'Restore Saved Custom Bar':'Customize This Token'}" aria-pressed="${custom}"><i class="fa-solid ${custom?'fa-link':'fa-code-branch'}" inert></i></button><small class="bg3-bar-source">${custom?'Custom':'Shared'}</small>`;
  }
  resources(ctx,data,pools=classResources(ctx.actor)){
    const e=economy(ctx),spells=ctx.actor.system.spells??{},hasSpellSlots=Object.values(spells).some(s=>Number(s.max)>0);
    let html=`<div class="bg3-economy-resources">${[['action','Action','●'],['bonus','Bonus Action','▲'],['reaction','Reaction','↶']].map(([key,name,symbol])=>`<button class="bg3-resource ${key} ${e[key]?'':'spent'}" data-economy="${key}" aria-label="${name}: ${e[key]} remaining" title="${name} · click to spend, right-click to restore"><i>${symbol}</i><span>${e[key]}</span></button>`).join('')}`;
    if(e.attacks>0)html+=`<span class="bg3-resource attacks" title="Attacks remaining in your Attack action">⚔ ${e.attacks}</span>`;
    html+='</div><div class="bg3-casting-resources">';
    if(pools.length)html+=`<div class="bg3-class-resources">${pools.map((r,i)=>`<button class="bg3-resource bg3-class-pool ${r.kind} ${hasSpellSlots?'with-spellcasting':''}" data-class-resource="${i}" aria-label="${esc(r.name)}: ${r.value} of ${r.max}" title="${esc(r.name)} · ${r.value}/${r.max} · click to ${r.itemId?'use feature':'spend a point'}, right-click to ${r.itemId?'open feature':'restore a point'}"><small>${esc(r.name)}</small><span class="bg3-pips" aria-hidden="true">${Array.from({length:Math.min(40,r.max)},(_,n)=>`<i class="${n<r.value?'':'spent'}">◆</i>`).join('')}</span><span class="bg3-pool-count">${r.value}/${r.max}</span></button>`).join('')}</div>`;
    html+='<div class="bg3-spell-resources">';
    for(const [key,spell] of Object.entries(spells)){
      if(!(Number(spell.max)>0))continue;
      const name=key==='pact'?'Pact Slots':`Level ${key.replace('spell','')} Spell Slots`;
      html+=`<button class="bg3-resource spell" data-spell-slots="${esc(key)}" aria-label="${name}: ${spell.value} of ${spell.max}" title="${name} · ${spell.value}/${spell.max} · click to spend one, right-click to restore one"><small>${key==='pact'?'P':key.replace('spell','')}</small><span class="bg3-pips" aria-hidden="true">${Array.from({length:Math.min(12,spell.max)},(_,i)=>`<i class="${i<spell.value?'':'spent'}">◆</i>`).join('')}</span></button>`;
    }
    html+='</div></div><div class="bg3-custom-resources">';
    for(const [i,r] of data.resources.entries()){
      if(r.itemId&&pools.some(pool=>pool.itemId===r.itemId))continue;
      const item=r.itemId?ctx.actor.items.get(r.itemId):null;
      const text=item?usesBadge(item):`${r.value??r.max}/${r.max}`;
      html+=`<button class="bg3-resource custom" data-custom="${i}" title="${esc(item?.name??r.name)} · click to use, right-click to configure">${item?`<img src="${esc(item.img)}" alt="">`:'<i>✦</i>'}<small>${esc(item?.name??r.name)}</small><span>${esc(text||'—')}</span></button>`;
    }
    return html+`</div><button class="bg3-add-resource" data-command="resource" aria-label="Add Resource" title="Track a feature, spell, item, or custom counter">+</button>`;
  }
  weapons(ctx,data){
    const type=data.weaponTab,index=data.weaponSet[type];
    const gear=data.weapons[type][index].map(id=>ctx.actor.items.get(id)).filter(isGear);
    return `<section class="bg3-section bg3-weapons" data-section="weapons"><header><span>Weapons</span></header><div class="bg3-weapon-tabs"><button data-weapon-type="melee" class="${type==='melee'?'active':''}" title="Melee Loadouts">${icon('swords')}</button><button data-weapon-type="ranged" class="${type==='ranged'?'active':''}" title="Ranged Loadouts">${icon('bow')}</button></div><div class="bg3-weapon-slots">${data.weapons[type][index].map((id,hand)=>this.slot(ctx,id,{section:type,index:hand,loadout:index,weapon:true,hand,locked:data.locked})).join('')}</div><div class="bg3-loadouts">${[0,1].map(i=>`<button data-loadout="${i}" class="${index===i?'active':''}" title="Equip ${type} loadout ${i+1}">${i+1===1?'I':'II'}</button>`).join('')}<small>${gear.length&&gear.every(item=>item.system.equipped)?'Equipped':'Stored'}</small></div></section>`;
  }
  gridSlots(ctx,data,section,title,columns){
    const slots=data.pages[data.page][section];
    let html='';
    for(let row=0;row<data.rows;row++)for(let column=0;column<columns;column++){
      const index=row*SECTION_COLUMNS+column;
      html+=this.slot(ctx,slots[index],{section,index,title,offscreen:column*44>=data.widths[section]});
    }
    return html;
  }
  section(ctx,data,section){
    const width=data.widths[section];
    const title=sectionName(section,ctx);
    return `<section class="bg3-section bg3-${section} ${width===0?'is-collapsed':''}" data-section="${section}" style="--section-width:${width}px"><header class="${section==='features'?'bg3-feature-headings':''}" draggable="${!data.locked}" data-section-drag="${section}">${section==='features'?'<span>Actions</span><span>Features</span>':`<span>${esc(title)}</span>${isCustomSection(section)?`<span class="bg3-section-tools"><button type="button" data-edit-section="${section}" aria-label="Edit ${esc(title)}" title="Edit Section Settings"><i class="fa-solid fa-pencil" inert></i></button><button type="button" data-hide-section="${section}" aria-label="Hide ${esc(title)} on this character" title="Hide on This Character"><i class="fa-solid fa-eye-slash" inert></i></button></span>`:''}`}</header><div class="bg3-section-content">${section==='features'?`<div class="bg3-generics">${Object.entries(GENERICS).map(([id,a])=>`<button class="bg3-slot bg3-generic" data-generic="${id}" aria-label="${a.name}">${icon(id)}<span class="bg3-cost ${actionCost(ctx.actor,id)}"></span></button>`).join('')}</div>`:''}<div class="bg3-viewport" ${width===0?'inert':''}><div class="bg3-grid">${this.gridSlots(ctx,data,section,title,Math.ceil(width/44))}</div></div></div><div class="bg3-section-rail"><div class="bg3-rail-controls"><button type="button" data-collapse-section="${section}" aria-label="Collapse ${esc(title)}" title="Collapse ${esc(title)} · Double-Click">◀</button><button type="button" data-expand-section="${section}" aria-label="Expand ${esc(title)}" title="Fully Expand ${esc(title)}">▶</button></div><div class="bg3-section-resize" data-resize="${section}" role="separator" tabindex="0" aria-label="Resize ${esc(title)} Section" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="${MAX_SECTION_WIDTH}" aria-valuenow="${width}" title="Drag to Resize ${esc(title)}"><span class="bg3-collapsed-title">${esc(title)}</span></div></div></section>`;
  }
  slot(ctx,id,{section,index,loadout,weapon=false,hand=0,offscreen=false,title}){
    const attributes=`tabindex="${offscreen?-1:0}" data-slot="${section}:${index}" ${weapon?`data-loadout-index="${loadout}"`:''}`;
    if(isMacro(id)){
      const macro=macroSlot(id);
      return `<div class="bg3-slot-wrap"><button ${attributes} class="bg3-slot filled ${macro.unavailable?'is-unavailable':''}" data-macro="${esc(id)}" draggable="true" aria-label="${esc(macro.name)} · Macro"><img src="${macro.image}" alt=""></button></div>`;
    }
    const item=id?ctx.actor.items.get(id):null;
    if(!item){
      const name=weapon?`${hand?'Off hand':'Main hand'} ${section}`:({features:'Slot a Feature',spells:'Slot a Spell',items:'Slot an Item'}[section]??`Slot into ${title??sectionName(section,ctx)}`);
      return `<div class="bg3-slot-wrap"><button ${attributes} class="bg3-slot empty" data-item="" draggable="false" aria-label="${esc(name)}"><span class="bg3-empty-icon">${weapon?(hand?'Ⅱ':'Ⅰ'):'+'}</span></button></div>`;
    }
    const state=itemState(item,null,ctx.actor),multiple=usableActivities(item).length>1;
    return `<div class="bg3-slot-wrap"><button ${attributes} class="bg3-slot filled ${state.unavailable?'is-unavailable':''}" data-item="${esc(item.id)}" draggable="true" ${multiple?'aria-haspopup="dialog" aria-expanded="false"':''} aria-label="${esc(item.name)}"><img src="${esc(item.img)}" alt="">${state.badge?`<span class="bg3-uses">${esc(state.badge)}</span>`:''}${multiple?'<span class="bg3-activity-indicator" aria-hidden="true"><i class="fa-solid fa-angles-up"></i></span>':''}${state.quantity?`<span class="bg3-quantity">${esc(state.quantity)}</span>`:''}${item.system?.level?`<span class="bg3-level">${item.system.level}</span>`:''}</button></div>`;
  }
  bind(ctx,data,pools=classResources(ctx.actor)){
    const root=this.root;
    const run=fn=>async e=>{try{await fn(e);}catch(error){console.error(`${ID} |`,error);ui.notifications.error(error.message);}};
    const nameInput=root.querySelector('[data-token-name]');
    if(nameInput){let committing=false;const commit=run(async()=>{if(committing||nameInput.value===tokenName(ctx))return;committing=true;try{await renameFromBar(ctx,nameInput.value);}finally{committing=false;nameInput.value=tokenName(ctx);this.schedule();}});nameInput.onchange=commit;nameInput.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();void commit(e);nameInput.blur();}else if(e.key==='Escape'){e.preventDefault();nameInput.value=tokenName(ctx);nameInput.blur();}};}
    root.querySelectorAll('[data-token-mode]').forEach(b=>b.onclick=()=>this.tokenControls.open(ctx,b.dataset.tokenMode,b));
    root.querySelectorAll('[data-edit-section]').forEach(b=>b.onclick=run(e=>{e.stopPropagation();return editSection(b.dataset.editSection,ctx);}));
    root.querySelectorAll('[data-hide-section]').forEach(b=>b.onclick=run(e=>{e.stopPropagation();return hideSection(b.dataset.hideSection,ctx);}));
    root.querySelectorAll('[data-command]').forEach(b=>b.onclick=run(e=>this.command(b.dataset.command,ctx,data,e)));
    root.querySelectorAll('[data-generic]').forEach(b=>{b.onclick=run(()=>serial(`${ctx.token.uuid}:barUse`,()=>generic(ctx,b.dataset.generic)));this.hover(b,()=>this.genericTooltip(ctx,b.dataset.generic));});
    root.querySelectorAll('[data-slot]').forEach(b=>{
      b.onclick=run(e=>{const [section,index]=b.dataset.slot.split(':');if(this.editor.active&&!['melee','ranged'].includes(section))return this.editor.toggle(ctx,{section,index:Number(index)});if(b.dataset.macro)return runMacro(ctx,b.dataset.macro,e);return b.dataset.item?this.useItem(ctx,ctx.actor.items.get(b.dataset.item),e):this.assign(ctx,b);});
      b.oncontextmenu=run(e=>{e.preventDefault();const [section,index]=b.dataset.slot.split(':');if(this.editor.active&&!['melee','ranged'].includes(section))return this.editor.menuAt(ctx,{section,index:Number(index)},e);return this.assign(ctx,b);});
      if(b.dataset.item)this.hover(b,()=>this.itemTooltip(ctx,ctx.actor.items.get(b.dataset.item),false,null,this.editor.active&&!/^(melee|ranged):/.test(b.dataset.slot)));
      if(b.dataset.macro)this.hover(b,()=>{
        const macro=macroSlot(b.dataset.macro);
        const hint=this.editor.active&&!/^(melee|ranged):/.test(b.dataset.slot)?'Click to select · Right-click for selection options':macro.hint;
        return `<header><img src="${macro.image}" alt=""><h2>${esc(macro.name)}</h2><small>Macro</small></header><footer>${hint}</footer>`;
      });
      b.ondragstart=e=>this.editor.startDrag(ctx,b,e);
      b.ondragover=e=>{e.preventDefault();b.classList.add('drop-target');};
      b.ondragleave=()=>b.classList.remove('drop-target');
      b.ondrop=run(async e=>{
        e.preventDefault();e.stopPropagation();b.classList.remove('drop-target');
        // Chromium clears the drag data store when the event handler yields.
        const raw=e.dataTransfer.getData('text/plain');
        if(await this.editor.drop(ctx,b,e))return;
        let drop;try{drop=JSON.parse(raw);}catch{return;}
        if(drop?.type==='Macro'){
          const macro=await resolveMacro(drop.uuid);
          return this.assignItem(ctx,b,macro.uuid);
        }
        if(drop?.type!=='Item'||!drop.uuid)return;
        const item=droppedItem(ctx,await fromUuid(drop.uuid));
        if(!item)throw new Error("Drag an item from this character's sheet.");
        await this.assignItem(ctx,b,item.id);
      });
    });
    root.querySelectorAll('[data-weapon-type]').forEach(b=>b.onclick=run(()=>editLayout(ctx,d=>{d.weaponTab=b.dataset.weaponType;})));
    root.querySelectorAll('[data-loadout]').forEach(b=>b.onclick=run(()=>editLayout(ctx,d=>equipLoadout(ctx,d,d.weaponTab,Number(b.dataset.loadout)))));
    root.querySelectorAll('[data-collapse-section]').forEach(b=>{b.ondblclick=run(e=>{e.preventDefault();e.stopPropagation();return this.setSectionWidth(ctx,b.dataset.collapseSection,0);});b.onclick=run(e=>{e.stopPropagation();if(e.detail===0)return this.setSectionWidth(ctx,b.dataset.collapseSection,0);});});
    root.querySelectorAll('[data-expand-section]').forEach(b=>b.onclick=run(e=>{e.stopPropagation();return this.setSectionWidth(ctx,b.dataset.expandSection,MAX_SECTION_WIDTH);}));
    root.querySelectorAll('[data-resize]').forEach(handle=>this.bindResize(handle,ctx,data,run));
    root.querySelectorAll('[data-section-drag]').forEach(h=>h.ondragstart=e=>{if(data.locked)return e.preventDefault();e.dataTransfer.setData('text/plain',JSON.stringify({bg3Section:h.dataset.sectionDrag}));});
    root.querySelectorAll('[data-section]').forEach(s=>{s.ondragover=e=>{if(!data.locked)e.preventDefault();};s.ondrop=run(async e=>{if(data.locked)return;e.preventDefault();let value;try{value=JSON.parse(e.dataTransfer.getData('text/plain'));}catch{return;}if(!data.order.includes(value.bg3Section))return;await editLayout(ctx,d=>{d.order=d.order.filter(k=>k!==value.bg3Section);d.order.splice(d.order.indexOf(s.dataset.section),0,value.bg3Section);});});});
    root.querySelectorAll('[data-economy]').forEach(b=>{b.onclick=run(()=>setEconomy(ctx,b.dataset.economy));b.oncontextmenu=run(e=>{e.preventDefault();return setEconomy(ctx,b.dataset.economy,true);});});
    root.querySelectorAll('[data-spell-slots]').forEach(b=>{b.onclick=run(()=>changeSpellSlots(ctx,b.dataset.spellSlots));b.oncontextmenu=run(e=>{e.preventDefault();return changeSpellSlots(ctx,b.dataset.spellSlots,true);});});
    root.querySelectorAll('[data-class-resource]').forEach(b=>{
      const pool=pools[Number(b.dataset.classResource)],item=ctx.actor.items.get(pool.itemId);
      if(item)this.hover(b,()=>this.itemTooltip(ctx,item,'class'));
      b.onclick=run(e=>item?this.useItem(ctx,item,e):this.changeClassResource(ctx,pool,-1));
      b.oncontextmenu=run(e=>{e.preventDefault();return item?item.sheet.render(true):this.changeClassResource(ctx,pool,1);});
    });
    root.querySelectorAll('[data-custom]').forEach(b=>{const item=ctx.actor.items.get(data.resources[Number(b.dataset.custom)].itemId);if(item)this.hover(b,()=>this.itemTooltip(ctx,item,true));b.onclick=run(e=>this.useResource(ctx,Number(b.dataset.custom),e));b.oncontextmenu=run(e=>{e.preventDefault();return this.configureResource(ctx,Number(b.dataset.custom));});});
    const resources=root.querySelector('[data-resource-drop]');resources.ondragover=e=>{e.preventDefault();};resources.ondrop=run(async e=>{e.preventDefault();let drop;try{drop=JSON.parse(e.dataTransfer.getData('text/plain'));}catch{return;}const item=drop.uuid?droppedItem(ctx,await fromUuid(drop.uuid)):null;if(!item||!usesBadge(item))throw new Error("Drop a feature, spell, or item with its own limited uses from this character.");await editLayout(ctx,d=>{if(!d.resources.some(r=>r.itemId===item.id))d.resources.push({itemId:item.id});});});
    const grip=root.querySelector('[data-command="move"]');grip.onpointerdown=e=>{
      if(e.button!==0)return;e.preventDefault();this.activities.close();grip.setPointerCapture(e.pointerId);const start={x:e.clientX,y:e.clientY};let offset={...data.offset};
      grip.onpointermove=ev=>{offset={x:Math.max(-innerWidth/2+100,Math.min(innerWidth/2-100,data.offset.x+ev.clientX-start.x)),y:Math.max(-innerHeight+220,Math.min(0,data.offset.y+ev.clientY-start.y))};root.style.setProperty('--offset-x',`${offset.x}px`);root.style.setProperty('--offset-y',`${offset.y}px`);};
      grip.onpointerup=run(async()=>{grip.onpointermove=null;grip.onpointerup=null;await editLayout(ctx,d=>{d.offset=offset;});});
    };
  }
  async assign(ctx,button){
    const [section,index]=(button.dataset.slot??button.dataset.assign).split(':');
    this.hideTooltip();
    const title={features:'Slot a Feature',spells:'Slot a Spell',items:'Slot an Item',melee:'Slot a Melee Weapon',ranged:'Slot a Ranged Weapon'}[section]??`Slot into ${sectionName(section,ctx)}`;
    const category=isCustomSection(section)?'all':isLoadout(section)?'items':section;
    const id=await pickItem(ctx,title,item=>matchesItem(item,section,Number(index)),{allowMacros:true,category});
    if(id===undefined)return;
    if(isMacro(id))await resolveMacro(id);
    await this.assignItem(ctx,button,id);
  }
  async setSectionWidth(ctx,key,width){
    await editLayout(ctx,d=>{if(Object.hasOwn(d.widths,key))d.widths[key]=Math.max(0,Math.min(MAX_SECTION_WIDTH,width));});
  }
  bindResize(handle,ctx,data,run){
    const key=handle.dataset.resize;
    handle.onkeydown=run(async e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      await editLayout(ctx,d=>{d.widths=resizeSections(d.widths,visibleSectionOrder(d,ctx),key,e.key==='Home'?-1000:e.key==='End'?1000:e.key==='ArrowRight'?8:-8);});
    });
    handle.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();e.stopPropagation();this.activities.close();this.resizing=true;
      const root=this.root,bounds=root.getBoundingClientRect();
      const scale=bounds.width/root.offsetWidth,start=e.clientX,order=visibleSectionOrder(data,ctx);
      // Keep clipped columns out of normal redraws. Only the two grids that
      // can grow during this gesture need full-width previews until release.
      const neighbor=order.slice(order.indexOf(key)+1).find(id=>data.widths[id]>0);
      const panels=[key,neighbor].filter(Boolean).map(id=>{
        const element=root.querySelector(`[data-section="${id}"]`);
        const grid=element.querySelector('.bg3-grid');
        grid.innerHTML=this.gridSlots(ctx,data,id,sectionName(id,ctx),SECTION_COLUMNS);
        this.editor.decorate(ctx,data,element);
        return {id,element,viewport:element.querySelector('.bg3-viewport'),rail:element.querySelector('[data-resize]')};
      });
      this.editor.paint();
      let widths={...data.widths};
      root.style.left=`${bounds.left}px`;root.style.transformOrigin='bottom left';root.style.transform=`translateY(${data.offset.y}px) scale(${scale})`;
      root.classList.add('is-resizing');handle.setPointerCapture(e.pointerId);
      const finish=async save=>{
        const width=root.getBoundingClientRect().width;
        handle.onpointermove=null;handle.onpointerup=null;handle.onpointercancel=null;
        if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId);
        document.removeEventListener('keydown',cancel);this.cancelResize=null;this.resizing=false;
        root.style.removeProperty('left');root.style.removeProperty('transform');root.style.removeProperty('transform-origin');root.classList.remove('is-resizing');
        try{if(save)await editLayout(ctx,d=>{d.widths=widths;d.offset.x=data.offset.x+(width-bounds.width)/2;});}
        finally{this.schedule();}
      };
      const cancel=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();run(()=>finish(false))(ev);}};
      this.cancelResize=()=>run(()=>finish(false))({});document.addEventListener('keydown',cancel);
      handle.onpointermove=ev=>{
        widths=resizeSections(data.widths,order,key,(ev.clientX-start)/scale);
        for(const {id,element,viewport,rail} of panels){
          const value=widths[id];
          element.style.setProperty('--section-width',`${value}px`);
          element.classList.toggle('is-collapsed',value===0);
          viewport.inert=value===0;
          rail.setAttribute('aria-valuenow',value);
        }
        this.paintResources();
        this.effectsDock?.layout();
      };
      handle.onpointerup=run(()=>finish(true));handle.onpointercancel=run(()=>finish(false));
    };
  }
  async assignItem(ctx,button,id,source){
    const [section,rawIndex]=(button.dataset.slot??button.dataset.assign).split(':'),index=Number(rawIndex);
    const weapon=isLoadout(section),loadout=Number(button.dataset.loadoutIndex);
    if(id&&!canDrop(ctx,id,section,index))throw new Error(`That item does not fit a ${section} slot.`);
    await editLayout(ctx,async d=>{
      const destination=weapon?d.weapons[section][loadout]:d.pages[d.page][section];
      const previous=destination[index];
      if(source?.owner===ctx.document.uuid){
        const [from,raw]=source.slot.split(':'),slot=Number(raw);
        const src=isLoadout(from)?d.weapons[from][Number(source.loadout)]:d.pages[source.page]?.[from];
        if(!src||src[slot]!==id)throw Error('The source slot changed. Try again.');
        if(src===destination&&slot===index)return;
        if(previous&&!canDrop(ctx,previous,from,slot))throw Error('The other icon does not fit the source slot. Choose an empty slot.');
        src[slot]=previous;
      }
      destination[index]=id;
      if(weapon&&isGear(ctx.actor.items.get(id)))await equipLoadout(ctx,d,section,loadout);
    });
  }
  async useItem(ctx,item,event){
    if(!item)return;
    const activities=usableActivities(item);
    if(activities.length>1){
      const anchor=event?.currentTarget??this.root?.querySelector(`[data-item="${item.id}"]`);
      if(anchor?.isConnected)return this.activities.open(ctx,item,anchor);
    }
    if(activities.length===1)return this.useActivity(ctx,activities[0],event);
    return serial(`${ctx.token.uuid}:barUse`,async()=>{this.usingActor=ctx.actor.uuid;try{return await (!activities.length&&Array.from(item.system?.activities??[]).length?item.displayCard():item.use({event}));}finally{this.usingActor=null;}});}
  async useActivity(ctx,activity,event){
    if(!activity.canUse)return ui.notifications.warn('That activity is no longer available.');
    return serial(`${ctx.token.uuid}:barUse`,async()=>{this.usingActor=ctx.actor.uuid;try{return await activity.use({event});}finally{this.usingActor=null;}});
  }
  async command(command,ctx,data,event){
    if(command==='customBar'){if(layout(ctx).locked)return;await setCustomBar(ctx,!hasCustomBar(ctx));this.editor.reset();return this.schedule();}
    if(command==='preferences')return this.editor.preferences(ctx);
    if(command==='finishEditing')return this.editor.finish(ctx);
    if(command==='sheet')return ctx.actor.sheet.render(true);
    if(command==='macros'){this.macroMode=true;return this.render();}
    if(command==='checks')return this.checks(ctx);
    if(command==='toggleMode'||command==='lock')return editLayout(ctx,d=>{d.locked=!d.locked;});
    if(command==='previous'||command==='next')return editLayout(ctx,d=>{d.page=(d.page+(command==='next'?1:-1)+d.pages.length)%d.pages.length;});
    if(command==='moreRows'||command==='fewerRows'){if(data.locked)return;return editLayout(ctx,d=>{d.rows=Math.max(2,Math.min(MAX_ROWS,d.rows+(command==='moreRows'?1:-1)));});}
    if(command==='endTurn'){if(isTurn(ctx))return game.user.isGM?game.combat.nextTurn():requestGM({action:'endTurn',source:ctx.token.uuid});return;}
    if(command==='rest'){const pick=await choose('Rest',`<p>${esc(ctx.actor.name)}</p>`,[{value:'short',label:'Short Rest'},{value:'long',label:'Long Rest'}]);if(!pick)return;return pick.button==='short'?ctx.actor.shortRest():ctx.actor.longRest();}
    if(command==='resource')return this.addResource(ctx);
  }
  async checks(ctx){
    const actor=ctx.actor,abilities=Object.entries(CONFIG.DND5E.abilities),skills=Object.entries(CONFIG.DND5E.skills),signed=n=>Number(n)>=0?`+${n}`:n;
    const content=`<div class="bg3-check-columns"><section><h3>Saving Throws</h3>${abilities.map(([key,a])=>`<button type="button" data-save="${key}"><span>${esc(label(a))}</span><b>${signed(actor.system.abilities[key]?.save?.value??actor.system.abilities[key]?.mod??0)}</b></button>`).join('')}</section><section><h3>Skills</h3>${skills.map(([key,s])=>`<button type="button" data-skill="${key}"><span>${actor.system.skills[key]?.proficient?'◆ ':''}${esc(label(s))}</span><b>${signed(actor.system.skills[key]?.total??0)}</b></button>`).join('')}</section></div><div>${actor.effects.some(e=>e.getFlag(ID,'kind')==='hide')?'<button type="button" data-reveal>End Hiding</button>':''}${actor.effects.filter(e=>e.getFlag(ID,'kind')==='grapple').map(e=>`<button type="button" data-escape="${e.id}">Escape Grapple · DC ${e.getFlag(ID,'dc')}</button>`).join('')}</div>`;
    return showPanel(actor.name,content,app=>{
      const root=app.element,close=()=>app.close();
      root.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{close();actor.rollSavingThrow({ability:b.dataset.save});});root.querySelectorAll('[data-skill]').forEach(b=>b.onclick=()=>{close();actor.rollSkill({skill:b.dataset.skill});});
      root.querySelector('[data-reveal]')?.addEventListener('click',()=>{close();clearHidden(actor);});
      root.querySelectorAll('[data-escape]').forEach(b=>b.onclick=()=>{close();requestGM({action:'escape',source:ctx.token.uuid,effect:b.dataset.escape}).catch(e=>ui.notifications.error(e.message));});
    });
  }
  async addResource(ctx,index){
    this.hideTooltip();
    const choice=await choose('Add Resource','<p>Track uses from a feature, spell, or item, or create your own counter.</p><p>You can also drag an entry with limited uses onto the resource strip. Spells that only spend Spell Slots are already tracked by the slot diamonds.</p>',[{value:'feature',label:'Feature'},{value:'spell',label:'Spell'},{value:'item',label:'Item'},{value:'custom',label:'Custom Counter'}],{width:520});
    if(!choice)return;
    if(choice.button==='custom')return this.configureResource(ctx,index,true);
    const kind=choice.button;
    const id=await pickItem(ctx,{feature:'Track a Feature',spell:'Track a Spell',item:'Track an Item'}[kind],i=>!!usesBadge(i)&&(kind==='feature'?i.type==='feat':kind==='spell'?i.type==='spell':!['feat','spell'].includes(i.type)),{category:{feature:'features',spell:'spells',item:'items'}[kind],allowClear:false,emptyText:'No matching entries with limited uses. Set up uses on the character sheet first. Spells that only use Spell Slots are tracked automatically.'});
    if(!id)return;
    await editLayout(ctx,d=>{if(d.resources.some((r,i)=>r.itemId===id&&i!==index))return;if(index===undefined)d.resources.push({itemId:id});else d.resources[index]={itemId:id};});
  }
  async configureResource(ctx,index,custom=false){
    const data=layout(ctx);const existing=data.resources[index];
    if(existing?.itemId&&!custom){
      const item=ctx.actor.items.get(existing.itemId);
      const choice=await choose('Tracked Resource',`<p><strong>${esc(item?.name??'Missing item')}</strong> · ${esc(usesBadge(item)||'No limited uses')}</p><p>Uses and recovery come from the character sheet. Click the resource to use it.</p>`,[{value:'replace',label:'Change Resource'},{value:'remove',label:'Remove'}]);
      if(choice?.button==='replace')return this.addResource(ctx,index);
      if(choice?.button==='remove')return editLayout(ctx,d=>{d.resources.splice(index,1);});
      return;
    }
    const r=existing&&!existing.itemId?existing:{name:'Resource',max:3,value:3,reset:'long'};
    const result=await choose('Custom Counter',`<label>Name<input name="name" value="${esc(r.name)}" required maxlength="40"></label><div class="bg3-form-row"><label>Current<input name="value" type="number" min="0" max="999" value="${r.value}" required></label><label>Maximum<input name="max" type="number" min="1" max="999" value="${r.max}" required></label></div><label>Recover on<select name="reset"><option value="long" ${r.reset==='long'?'selected':''}>Long Rest</option><option value="short" ${r.reset==='short'?'selected':''}>Short or Long Rest</option><option value="turn" ${r.reset==='turn'?'selected':''}>Start of turn</option><option value="manual" ${r.reset==='manual'?'selected':''}>Manual</option></select></label>`,[{value:'save',label:'Save'},...(index!==undefined?[{value:'remove',label:'Remove'}]:[])]);
    if(!result)return;await editLayout(ctx,d=>{if(result.button==='remove')d.resources.splice(index,1);else{const f=result.data;const next={name:f.get('name'),value:Math.min(Number(f.get('value')),Number(f.get('max'))),max:Number(f.get('max')),reset:f.get('reset')};if(index===undefined)d.resources.push(next);else d.resources[index]=next;}});
  }
  async useResource(ctx,index,event){const r=layout(ctx).resources[index];if(r.itemId)return this.useItem(ctx,ctx.actor.items.get(r.itemId),event);return editLayout(ctx,d=>{d.resources[index].value=Math.max(0,(d.resources[index].value??d.resources[index].max)-1);});}
  async changeClassResource(ctx,pool,delta){return serial(`${ctx.document.uuid}:classResource`,async()=>{const resource=ctx.actor.system.resources[pool.resourceKey];await ctx.actor.update({[`system.resources.${pool.resourceKey}.value`]:Math.max(0,Math.min(resource.max,resource.value+delta))});});}
  hover(button,content,onShow){
    const show=()=>{
      clearTimeout(this.hoverTimer);clearTimeout(this.leaveTimer);
      const generation=++this.tooltipGeneration;
      this.hoverTimer=setTimeout(async()=>{
        const html=await content();if(generation!==this.tooltipGeneration||!button.isConnected)return;
        this.tooltip?.remove();const tip=this.tooltip=document.createElement('aside');
        tip.className='bg3-tooltip';tip.setAttribute('role','tooltip');tip.innerHTML=html;document.body.append(tip);
        onShow?.(tip);
        const r=button.getBoundingClientRect(),t=tip.getBoundingClientRect();
        tip.style.left=`${Math.max(8,Math.min(innerWidth-t.width-8,r.left))}px`;tip.style.top=`${Math.max(8,r.top-t.height-14)}px`;
        tip.onmouseenter=()=>clearTimeout(this.leaveTimer);tip.onmouseleave=leave;
      },250);
    };
    const leave=()=>{clearTimeout(this.hoverTimer);this.tooltipGeneration++;this.leaveTimer=setTimeout(()=>this.hideTooltip(),180);};
    button.onmouseenter=show;button.onfocus=show;button.onmouseleave=leave;button.onblur=leave;
  }
  hideTooltip(){clearTimeout(this.hoverTimer);clearTimeout(this.leaveTimer);this.tooltipGeneration++;this.tooltip?.remove();this.tooltip=null;}
  genericTooltip(ctx,id){const a=GENERICS[id],cost=actionCost(ctx.actor,id);return `<header>${icon(id)}<h2>${a.name}</h2><small>Common Action</small></header><div class="bg3-tooltip-description"><p>${a.description}</p></div><footer><i class="${cost}">●</i> ${cost==='attack'?'One attack':cost==='bonus'?'Bonus Action':'Action'}</footer>`;}
  async itemTooltip(ctx,item,resource=false,selectedActivity=null,selecting=false){
    if(!item)return '';const system=item.system,activities=selectedActivity?[selectedActivity]:usableActivities(item),a=activities[0];
    const description=await foundry.applications.ux.TextEditor.implementation.enrichHTML([selectedActivity?.description?.chatFlavor,system.description?.value].filter(Boolean).join('<hr>'),{async:true,secrets:ctx.actor.isOwner,relativeTo:item,rollData:ctx.actor.getRollData()});
    const facts=[];if(a?.range?.value)facts.push(`${a.range.value} ${label(CONFIG.DND5E.distanceUnits?.[a.range.units]??a.range.units)}`);if(a?.duration?.value)facts.push(`${a.duration.value} ${label(CONFIG.DND5E.timePeriods?.[a.duration.units]??a.duration.units)}`);
    for(const activity of activities){if(activity.labels?.toHit)facts.push(`${activity.labels.toHit} to hit`);if(activity.save?.dc?.value)facts.push(`DC ${activity.save.dc.value} ${[...(activity.save.ability??[])].map(k=>label(CONFIG.DND5E.abilities[k])).join(' / ')} save`);for(const damage of activity.labels?.damages??[])facts.push(`${damage.formula??''} ${damage.damageType??''}`.trim());}
    if(system.properties?.has?.('concentration'))facts.push('Concentration');if(system.properties?.has?.('ritual'))facts.push('Ritual');if(selectedActivity&&activityUses(selectedActivity))facts.push(`${activityUses(selectedActivity)} activity uses`);else if(usesBadge(item))facts.push(`${usesBadge(item)} uses`);if(Number(system.quantity)>1)facts.push(`Quantity ${system.quantity}`);
    const state=itemState(item,selectedActivity,ctx.actor);
    const subtitle=item.type==='spell'?`${system.level?'Level '+system.level:'Cantrip'} ${label(CONFIG.DND5E.spellSchools?.[system.school])}`:label(CONFIG.Item.typeLabels?.[item.type]??item.type);
    return `<header><img src="${esc(selectedActivity?.img||item.img)}" alt=""><h2>${esc(selectedActivity?.name??item.name)}</h2><small>${selectedActivity?`${esc(item.name)} · `:''}${esc(subtitle)}</small></header>${state.reasons.length?`<div class="bg3-unavailable-reason">${state.reasons.map(esc).join('<br>')}</div>`:''}<div class="bg3-tooltip-description">${description||'<p>No description provided.</p>'}</div>${facts.length?`<div class="bg3-tooltip-facts">${facts.map(f=>`<span>${esc(f)}</span>`).join('')}</div>`:''}${activities.length>1?`<div class="bg3-tooltip-facts">${activities.map(a=>`<span>${esc(a.name)}</span>`).join('')}</div>`:''}<footer><i class="${a?.activation?.type??'action'}">●</i> ${esc(label(CONFIG.DND5E.activityActivationTypes?.[a?.activation?.type]??a?.activation?.type??'Use item'))}${item.type==='spell'&&system.level>0&&!usesBadge(item)?` · Level ${system.level} spell slot`:''}<small>${selecting?'Click to select · Right-click for selection options':selectedActivity?'Click to use this activity':activities.length>1&&!resource?'Click to choose an activity · Right-click to change this slot':resource==='class'?'Right-click to open feature':resource?'Right-click to configure this resource':'Right-click to change this slot'}</small></footer>`;
  }
}
