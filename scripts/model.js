export const ID = "bg3-combat-bar";
export const PAGE_COUNT = 10;
export const SECTION_COLUMNS = 12;
export const MAX_ROWS = 6;
export const MAX_SECTION_WIDTH = SECTION_COLUMNS*44-2;
export const SECTIONS = { features: 72, spells: 72, items: 72 };
export const DEFAULT_WIDTHS = {features:262,spells:262,items:174};
export const GENERICS = {
  dash: { name: "Dash", description: "Gain additional movement equal to your current speed for this turn.", cost: "action" },
  disengage: { name: "Disengage", description: "Your movement does not provoke Opportunity Attacks for the rest of this turn.", cost: "action" },
  hide: { name: "Hide", description: "While out of enemy sight and heavily obscured or behind sufficient cover, make a DC 15 Dexterity (Stealth) check. On success, become Invisible while hidden. The roll is the DC to find you. Attacking or casting a spell with a Verbal component ends hiding.", cost: "action" },
  grapple: { name: "Grapple", description: "Replace one attack. A creature within 5 feet, no more than one size larger, chooses a Strength or Dexterity save against 8 + your Strength modifier + proficiency. On failure, it is Grappled. You need a free hand. Use the target's condition control to escape or release.", cost: "attack" },
  shove: { name: "Shove", description: "Replace one attack. A creature within 5 feet, no more than one size larger, chooses a Strength or Dexterity save. On failure, knock it Prone or push it 5 feet away from you.", cost: "attack" }
};
export const clone = value => structuredClone(value);
export const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const isCustomSection = key => typeof key==='string' && /^custom-[a-zA-Z0-9_-]+$/.test(key);
export function newPage(customIds=[]) { return Object.fromEntries([...Object.keys(SECTIONS),...customIds.filter(isCustomSection)].map(key => [key, Array(72).fill(null)])); }
export function defaultLayout(customIds=[]) {
  return { version: 3, locked: false, page: 0, pages: Array.from({length:PAGE_COUNT},()=>newPage(customIds)), rows:2,
    order: ["weapons",...Object.keys(SECTIONS),...customIds], widths: {...DEFAULT_WIDTHS,...Object.fromEntries(customIds.map(id=>[id,174]))},
    weapons: { melee: [[null,null],[null,null]], ranged: [[null,null],[null,null]] },
    weaponTab: "melee", weaponSet: {melee:0,ranged:0}, activeLoadout: null, resources: [], offset: {x:0,y:0} };
}
export function normalizeLayout(saved,customIds=[]) {
  const extras=[...new Set([...customIds,...Object.keys(saved?.widths??{}),...(Array.isArray(saved?.order)?saved.order:[]),...(Array.isArray(saved?.pages)?saved.pages:[]).flatMap(p=>Object.keys(p??{}))])].filter(isCustomSection);
  const base = defaultLayout(extras),keys=[...Object.keys(SECTIONS),...extras];
  if (!saved || ![1,2,3].includes(saved.version)) return base;
  // Rebuild page arrays below. Cloning every saved slot first doubles the work.
  const {pages, ...metadata}=saved;
  const legacy=saved.version===1,result={...base,...clone(metadata),version:3};
  const migratePage=p=>Object.fromEntries(keys.map(key=>{
    const n=72;
    const slots=Array(n).fill(null),oldColumns=key==='items'?4:6;
    for(const [i,id] of (Array.isArray(p?.[key])?p[key]:[]).entries()){
      const index=legacy&&!isCustomSection(key)?Math.floor(i/oldColumns)*SECTION_COLUMNS+i%oldColumns:i;
      if(index<n&&typeof id==='string')slots[index]=id;
    }
    return [key,slots];
  }));
  result.pages=Array.from({length:PAGE_COUNT},(_,i)=>migratePage(pages?.[i]));
  // Keep any pages beyond the new ten-page limit in flags rather than discarding assignments.
  if(saved.pages?.length>PAGE_COUNT)result.archivedPages=[...(saved.archivedPages??[]),...saved.pages.slice(PAGE_COUNT).map(migratePage)];
  result.page=Math.max(0,Math.min(PAGE_COUNT-1,Math.trunc(Number(saved.page)||0)));
  result.rows=Math.max(2,Math.min(MAX_ROWS,Math.trunc(Number(saved.rows)||2)));
  result.widths=Object.fromEntries(keys.map(key=>{
    const value=saved.widths?.[key],old=Number(value);
    const valid=value!==null&&value!==undefined&&Number.isFinite(old)&&old>=0;
    const width=valid&&(!legacy||old>0)?(legacy?old/2*44-2:old):(DEFAULT_WIDTHS[key]??174);
    return [key,Math.max(0,Math.min(MAX_SECTION_WIDTH,width))];
  }));
  result.order=[...new Set([...(Array.isArray(saved.order)?saved.order:[]).filter(k=>k==='weapons'||keys.includes(k)),'weapons',...keys])];
  result.weapons={};
  for(const type of ['melee','ranged'])result.weapons[type]=Array.from({length:2},(_,i)=>Array.from({length:2},(_,j)=>saved.weapons?.[type]?.[i]?.[j]??null));
  return result;
}
export function resizeSections(widths,order,key,delta) {
  const next={...widths},neighbor=order.slice(order.indexOf(key)+1).find(k=>k in widths&&widths[k]>0);
  const minimum=0,maximum=MAX_SECTION_WIDTH;
  let change=Math.max(minimum-widths[key],Math.min(maximum-widths[key],delta));
  next[key]+=change;if(neighbor)next[neighbor]=Math.max(minimum,Math.min(maximum,widths[neighbor]-change));
  return next;
}
export const isBarItem = item => ['weapon','feat','spell','consumable','equipment','tool','loot','container'].includes(item?.type);
export function matchesItem(item, section, hand=0) {
  if (!item) return false;
  if (isCustomSection(section)) return isBarItem(item);
  if (section === "features") return item.type === "feat";
  if (section === "spells") return item.type === "spell";
  if (section === "items") return ["consumable","equipment","tool","loot","container"].includes(item.type);
  if (hand === 1 && item.type === "equipment" && item.system?.type?.value === "shield") return true;
  if (item.type !== "weapon") return false;
  const type = item.system?.type?.value ?? item.system?.weaponType ?? "";
  const ranged = ["simpleR","martialR","naturalR","siege"].includes(type);
  return section === "ranged" ? ranged : section === "melee" && !ranged;
}
export function usesBadge(item) {
  const uses = item?.system?.uses;
  const max = Number(uses?.max);
  if (max > 0) return `${uses.value ?? Math.max(0,max-Number(uses.spent || 0))}/${max}`;
  const activities = Array.from(item?.system?.activities ?? []);
  const limited = activities.find(a => Number(a.uses?.max) > 0);
  if (limited) return `${limited.uses.value ?? Math.max(0,Number(limited.uses.max)-Number(limited.uses.spent || 0))}/${limited.uses.max}`;
  if (item?.type === "consumable") return String(item.system.quantity ?? 0);
  return "";
}
export function turnKey(combat) { return combat?.started ? `${combat.id}:${combat.round}:${combat.turn}` : "outside"; }
export function freshEconomy(key) { return {key, action:1, bonus:1, reaction:1, attacks:0, attackAction:false, dash:0}; }
export function spendEconomy(state, cost, attacksPerAction=1) {
  const next = clone(state);
  if (cost === "attack") {
    if (next.attackAction && next.attacks > 0) next.attacks--;
    else if (next.action > 0) { next.action--; next.attackAction=true; next.attacks=Math.max(0,attacksPerAction-1); }
    else return null;
  } else if (["action","bonus","reaction"].includes(cost)) {
    if (next[cost] < 1) return null;
    next[cost]--;
  }
  return next;
}
export function sizeAllowed(source, target) {
  const sizes = ["tiny","sm","med","lg","huge","grg"];
  return sizes.indexOf(target) <= sizes.indexOf(source)+1;
}
export function isPushDestination(source, start, end, distance, tolerance=0.05) {
  const moved = Math.hypot(end.x-start.x,end.y-start.y);
  const before = Math.hypot(start.x-source.x,start.y-source.y);
  const after = Math.hypot(end.x-source.x,end.y-source.y);
  const dot = (end.x-start.x)*(start.x-source.x)+(end.y-start.y)*(start.y-source.y);
  return Math.abs(moved-distance) <= tolerance && after > before && dot > 0;
}
