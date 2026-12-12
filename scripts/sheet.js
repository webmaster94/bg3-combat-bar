import {context, editLayout} from './state.js';
import {representedActor, droppedItem} from './layout-storage.js';
import {SECTION_COLUMNS, matchesItem, isCustomSection, isBarItem, escapeHTML as esc} from './model.js';
import {sectionName, visibleSectionOrder} from './sections.js';
import {groupsFor} from './groups.js';

function sheetContext(actor, current) {
  if (actor.token) return context(actor.token);
  if (current?.actor === actor || (current && representedActor(current) === actor)) return current;
  return {actor, document:actor};
}

// Prefer a visible, ungrouped slot. Never overwrite an assignment, change
// equipment or put an item into a named group without the player's direction.
export function placeSheetItem(ctx, data, item) {
  if (item.type === 'weapon') {
    const type = matchesItem(item, 'ranged') ? 'ranged' : 'melee';
    const active = data.weaponSet[type];
    for (const index of [active, 1-active]) {
      const slots = data.weapons[type][index];
      const hand = slots.indexOf(null);
      if (hand < 0) continue;
      slots[hand] = item.id;
      data.weaponTab = type;
      data.weaponSet[type] = index;
      return (type === 'ranged' ? 'Ranged' : 'Melee') + ' Loadout ' + (index+1);
    }
  }

  const sections = visibleSectionOrder(data, ctx)
    .filter(key => data.widths[key] >= 42 && matchesItem(item, key))
    .sort((a,b) => Number(isCustomSection(a)) - Number(isCustomSection(b)));
  for (let offset=0; offset<data.pages.length; offset++) {
    const page = (data.page+offset) % data.pages.length;
    const groups = groupsFor(data, page);
    for (const key of sections) {
      const slots = data.pages[page][key];
      const columns = Math.floor((data.widths[key]+2)/44);
      const reserved = new Set(groups.filter(g => g.section === key).flatMap(g => g.slots));
      for (let row=0; row<data.rows; row++) for (let col=0; col<columns; col++) {
        const index = row*SECTION_COLUMNS+col;
        if (slots[index] || reserved.has(index)) continue;
        slots[index] = item.id;
        data.page = page;
        return sectionName(key,ctx) + ' · Page ' + (page+1);
      }
    }
  }
  throw Error('No free matching slot. Expand a section, clear a slot, or add a custom section.');
}

export function addSheetOption(item, options, current) {
  const actor = item?.actor;
  if (!actor?.isOwner || actor.pack || !['character','npc'].includes(actor.type) || !isBarItem(item)) return;
  const send = async () => {
    try {
      const ctx = sheetContext(actor, current);
      const owned = ctx && droppedItem(ctx, item);
      if (!ctx?.actor.isOwner || !owned || !ctx.actor.items.has(owned.id)) throw Error('This item is no longer available on this character.');
      let location;
      await editLayout(ctx, data => { location = placeSheetItem(ctx, data, owned); });
      ui.notifications.info(esc(owned.name) + ' → ' + esc(location));
    } catch (error) {
      ui.notifications.warn(error.message);
    }
  };
  const label = 'Send to Combat Bar';
  const icon = '<i class="fa-solid fa-table-cells" inert></i>';
  options.push(game.release?.generation >= 14 ? {label, icon, onClick:send} : {name:label, icon, callback:send});
}
