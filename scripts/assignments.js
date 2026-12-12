import {ID, isBarItem, matchesItem, isCustomSection, escapeHTML as esc} from './model.js';

// Item IDs are local to the creature. Macro UUIDs refer to Foundry documents,
// never to a command copied from a drag payload or another player's flags.
export const isMacro = id => typeof id === 'string' && /^(?:Compendium\.[^.]+\.[^.]+\.)?Macro\.[\w-]+$/.test(id);
export const isLoadout = section => section === 'melee' || section === 'ranged';
export const isGear = item => item?.type === 'weapon' || (item?.type === 'equipment' && item.system?.type?.value === 'shield');

export function canDrop(ctx, id, section, hand=0) {
  if (isMacro(id)) return true;
  const item = ctx.actor.items.get(id);
  return matchesItem(item, section, hand) || (globalThis.game?.settings?.get(ID, 'allowAnySlot') === true &&
    (isLoadout(section) || ['items','features','spells'].includes(section) || isCustomSection(section)) &&
    isBarItem(item));
}

export function macroPreview(uuid) {
  if (uuid.startsWith('Macro.')) return game.macros.get(uuid.slice(6));
  // A compendium index entry has the image and name without an async fetch.
  const [,scope,pack,,id] = uuid.split('.');
  const collection = game.packs.get(scope + '.' + pack);
  return collection?.visible ? collection.index.get(id) : null;
}

export async function resolveMacro(uuid) {
  if (!isMacro(uuid)) throw Error('Drop a Foundry macro from the Macro Directory.');
  const macro = await fromUuid(uuid);
  if (macro?.documentName !== 'Macro' || !macro.canExecute) {
    throw Error('This macro is missing or you do not have permission to run it.');
  }
  return macro;
}

export async function runMacro(ctx, uuid, event) {
  const macro = await resolveMacro(uuid);
  const actor = ctx.actor, token = ctx.token?.object;
  const speaker = foundry.documents.ChatMessage.implementation.getSpeaker({actor, token});
  return macro.execute({actor, token, speaker, event});
}

export function macroSlot(uuid) {
  const macro = macroPreview(uuid);
  const name = macro?.name ?? 'Missing Macro';
  const unavailable = !macro || macro.canExecute === false;
  return {
    name, unavailable,
    image: esc(macro?.img || 'icons/svg/dice-target.svg'),
    hint: unavailable ? 'Macro unavailable · Right-click to change this slot' : 'Run Macro · Right-click to change this slot'
  };
}
