# BG3 Combat Bar

A combat interface inspired by Baldur's Gate 3 for Foundry VTT 13.351 or 14 and D&D 5e 5.3.3. The frames and common-action icons are original artwork. This module does not require Argon.

## Installation

In Foundry's **Install Module** dialog, paste this manifest URL:

```text
https://github.com/webmaster94/bg3-combat-bar/releases/latest/download/module.json
```

Extract `bg3-combat-bar-0.1.21.zip` into your Foundry `Data/modules` directory, then enable **BG3 Combat Bar** in Module Management. On Forge, use **My Foundry → Summon Import Wizard** to import the ZIP, then enable it in the world.

The bar appears during combat for the selected owned PC or NPC. If nothing is selected, it follows the owned current combatant or the user's assigned character. The GM-controlled world setting **Show outside combat** allows everyone to prepare their bars before combat. **Bar scale** remains a personal client setting. Both settings apply when saved without a browser reload; changing scale updates the existing bar in place.

For Foundry v13, use D&D5e **5.3.3**, the latest system release supported by v13 as of September 14, 2026. D&D5e 6 requires Foundry v14. The same module ZIP supports both Foundry generations. See [the official system compatibility list](https://foundryvtt.com/packages/dnd5e).

## Controls

- Drag a Foundry macro from the Macro Directory to any assignable slot, including either hand in a loadout. You can also open the slot picker and search **Macros**. In Play mode, click to run the macro with the displayed actor, token, and chat speaker. The bar saves a reference to the macro and checks your permission when you run it. Shared bars do not grant access to private macros.
- Enable **Allow Items in Any Slot** in your own BG3 Combat Bar settings to drag items, features, spells, and weapons between sections. This is off by default. The picker always opens on matching entries. Turning the setting off keeps existing assignments. Only weapons and shields participate in equipment changes. The fixed Actions and resource controls keep their dedicated functions.
- Right-click an owned entry on the D&D character sheet and choose **Send to Combat Bar**. The bar looks for an empty visible slot outside named groups, starting on the current page and preferring the matching section before custom sections. It switches to the destination page. Weapons go to an available matching loadout without automatically changing equipment. If there is no room, the bar warns you and keeps all assignments.

- Enter Build mode to select slots. Right-click a slot and choose **Assign Item…** to fill or replace it from the actor's matching items, or drop a sheet item onto it. Items from the represented actor's sheet are mapped to the selected creature's own copy; unrelated actors' items are rejected. Weapon slots keep their direct click/right-click picker in Build mode.
- In Play mode, left-click an assigned item, spell, or feature to use it through D&D's activity workflow. Left-click an empty slot to assign, or right-click any slot to assign, replace, or clear it. Build mode provides multi-selection and the editing menu. Alt-click has no separate slot-assignment behavior.
- The weapon tabs select melee or ranged loadouts. Each has two numbered loadouts with a main-hand and off-hand slot. Assigning a weapon or selecting a numbered loadout equips that loadout and unequips weapons managed by the other loadouts. Off-hand slots also accept shields.
- Drag assigned icons to exchange slots. Drag section headings to reorder features, spells, and items within their shared frame. Drag the colored right border of a feature, spell, or item section to adjust its visible width smoothly. The next expanded section gives or receives space where possible; collapsed neighbors remain collapsed. Slots retain their positions; narrowing the window clips them, including partial slots, without scrolling or wrapping. Widen the section to reveal them again. Sections can now shrink completely to narrow rails, with their titles running vertically inside. Rails sit below the title row. The rail has one contextual control: expanded or partially open sections show a left arrow (double-click to collapse), while fully collapsed sections show a right arrow in the same position (click to expand all twelve columns). These controls work in both Build and Play. Features collapse leaves the fixed Actions icons visible. Collapsing preserves every assignment and group, across all pages. Escape cancels a resize. The focused border also accepts Left/Right arrows and Home/End. Drag the diamond above the portrait to move the whole bar.
- The up arrow advances from page 1 to page 2; the down arrow returns to the previous page, wrapping from page 1 to page 10. The adjacent **Rows + / −** controls reveal between two and six rows, starting at two. Reducing rows hides their assignments until expanded again. Weapons and resources are shared across pages. The mode button shows its destination: crossed tools enter Build mode, and the triangle enters Play mode. Both modes allow item assignment, replacement, clearing, item/group dragging, resource configuration, page changes, and weapon switching. Build mode additionally allows multi-selection, group creation/removal, renaming, section rearrangement and row changes. Section dividers and the whole-bar drag handle work in either mode.
- The grid button beside the mode button, below the page and row controls, switches to Foundry's macro bar. **Shift+B** also switches bars. A return button remains above the macro bar.
- Click the die outside the left edge of the portrait for skills, saving throws, ending Hide, and escaping a grapple. Click the portrait to open the character sheet.
- Click an action, bonus-action, or reaction resource to mark it spent. Right-click to restore it, for corrections or additional actions granted by another feature. Reactions used through system activities are tracked, and recover at the start of the character's next turn.
- Click a spell-slot level or Pact Magic group to spend one slot; right-click to restore one. These controls update the character sheet's slot pool directly and stop at zero or its maximum. Actions and Features have separate headings above their respective grids.
- In either mode, click **+** in the resource strip and choose **Feature**, **Spell**, **Item**, or **Custom Counter**. The first three open a picker for entries on the character with their own limited uses. You can also drag an entry with limited uses onto the resource strip. Spells that only use spell slots are already tracked by the slot diamonds. Custom counters can recover on a turn, short rest, or long rest. Item-backed resources use the item's own consumption and recovery rules.
- Monk's Focus, Ki, Font of Magic, Sorcery Points, and Metamagic Adept resources appear automatically from their feature's prepared uses. Class points use circles, while spell slots use diamonds. Monk circles are red. Sorcery circles are pink when the actor has spell slots and purple otherwise. A fitted ornamental tier places class points above spell slots; noncasters keep a compact single resource row. Both tiers are centered and share one continuous outline, without a border between them. No spellcasting class is required to track feat-granted points.
- Click a class-point resource to use its feature through the system, and right-click to open the feature sheet. Uses, scale formulas, and rest recovery stay owned by the original feature. A manually tracked copy of the same feature is hidden from the lower strip to avoid duplicate counters. Older sheets with labeled Focus Points, Ki Points, or Sorcery Points actor resources are also supported; click those to spend one point, and right-click to restore one.
- End turn is enabled only on this token's turn. Rest opens the system's short- or long-rest workflow.

Assignments live in `flags.bg3-combat-bar.layout` on the represented Actor by default, including for unlinked tokens. All creatures represented by that Actor share slot assignments, sections, groups, widths, and loadout definitions across scenes. A custom override stores its layout on that TokenDocument instead.

For an unlinked creature, enter Build mode and click **Customize This Token** under Preferences. It creates a private copy of the shared bar, or restores that token's previously saved custom bar. **Use Shared Bar** returns to the actor's shared layout while retaining the custom layout for later. The Shared/Custom label shows which bar you are editing.

Health, item uses, spell slots, and action economy remain on each creature. Unlinked creatures also keep their own current page, Build/Play mode, weapon selection, and custom-counter values. Equipping or using an item never operates on the template Actor. Shared layout edits do not consume another creature's resources.

On the active GM's first load after upgrading, a represented Actor with no saved bar is seeded from the first existing unlinked-token bar found in scene order. Other existing token bars are preserved as saved custom bars; migration never overwrites an already configured actor bar. Linked actors continue using their actor bar as before.

The Spells section appears only when the character has spellcasting classes, spell-slot capacity, spell items (including cantrips), or item/feature Cast activities linked to spells. Spent slots, unprepared spells, and depleted item charges do not hide it. Characters without any of these omit the section in both modes; its saved assignments, groups, and width are preserved for later. Visibility follows character and item changes without reloading.

The GM can enable **Disable Action Enforcement** in BG3 Combat Bar settings to allow actions, bonus actions, reactions, and attacks after the bar's counters are spent. Tracking continues, counters stay at zero when exhausted, and the setting takes effect immediately without reloading. It controls BG3's enforcement only; D&D and Midi-QOL retain their own resource rules. Enforcement remains enabled by default.

## 2024 actions

Dash consumes an action and adds the current movement speeds for the remainder of the turn. Disengage consumes an action and creates a temporary **Disengage** effect. Automation that recognizes that effect name, including Gambit's opportunity-attack handler, can honor it.

Hide normally consumes an action. After confirming the cover and visibility requirements, it rolls Stealth against DC 15. Success applies Invisible while hidden and stores the discovery DC. Attack rolls and spells with a Verbal component end this module's hiding effect. Use **End hiding** when an enemy discovers the creature or it makes noise. Foundry cannot determine all of those narrative events from scene geometry.

Grapple and shove replace an attack. A target within 5 feet and no more than one size larger saves against 8 + Strength modifier + proficiency. An NPC automatically uses its stronger Strength or Dexterity save. With Midi-QOL, an active player owner receives the save through Midi's roll request. A failed save immediately applies the condition or movement. No separate GM approval is required. An active GM client performs updates to tokens the initiating player does not own.

Shove offers Prone or a 5-foot push. Gold circles mark unoccupied destinations away from the source; walls, scene boundaries, and occupied spaces are checked again before moving. Escape cancels destination selection before an attack is spent. Pushes use Foundry's displacement movement so they do not spend the target's movement allowance.

Grapples record their source and escape DC. Leaving reach or incapacitating the source removes the grapple. The target can attempt Athletics or Acrobatics to escape using an action. A GM can remove the effect to release the target.

Extra Attack is recognized from an actor feature identifier/name, with Fighter progression for three and four attacks. NPC multiattack and unusual attack replacements vary by feature; set the flag below when needed. Special reach, automatic grapples on a hit, legendary resistance, and bespoke monster abilities should use their system items and Midi workflows.

## Active Effect flags

Add an Active Effect to a feature and enable **Transfer to actor**. Use **Override**, priority 20.

| Key | Value | Effect |
| --- | --- | --- |
| `flags.bg3-combat-bar.hideAsBonusAction` | `true` | Hide costs a bonus action. |
| `flags.bg3-combat-bar.actionCosts.dash` | `bonus` | Dash costs a bonus action. |
| `flags.bg3-combat-bar.actionCosts.disengage` | `bonus` | Disengage costs a bonus action. |
| `flags.bg3-combat-bar.actionCosts.hide` | `bonus` | Explicit Hide cost override. |
| `flags.bg3-combat-bar.attacksPerAction` | `2` | Attacks granted by an Attack action. |
| `flags.bg3-combat-bar.grappleAbility` | `dex` | Use Dexterity for grapple and shove DCs, for eligible Martial Arts users. |

These are actor flags applied by the feature's transferred effect. A non-transferred effect on an item does not change the actor's action costs.

## Midi-QOL

Items use `item.use()` and the system activity hooks, allowing Midi-QOL to run its normal attack, damage, resource, and effect workflows. Common grapple and shove saves use Midi's `rollAbility` socket handler when available. The module then applies the condition or push after resolving the save. It also works without Midi-QOL, using the D&D roll APIs and a GM request for documents a player cannot update.

When Midi-QOL reaction tracking is enabled for the actor, its reaction counter is authoritative. The bar reads that counter, including extra reactions, and uses Midi's API for manual spending and restoring. Reactions prompted by Midi update the bar without spending twice. Without Midi-QOL installed, or with its reaction tracking disabled, the bar maintains its own counter. Reaction activities spend it automatically, clicks spend it manually, and right-click restores it. It refreshes at the start of that actor's next turn, not at the round boundary.

## Item availability and pickers

The bottom badge shows limited uses or **∞** for unrestricted use. Activities that consume another resource or spell slots never receive an infinity badge. Stacked items show their quantity at the top right, separately from per-item uses. Double upward chevrons mark slots that open an activity grid.

Unavailable icons turn gray and fade slightly. Their tooltips explain the reason in red: not prepared, not attuned, depleted uses, depleted quantity, or insufficient resources. A spell stays available if a suitable higher-level or Pact Magic slot remains, regardless of whether upcasting improves its effects. An item with a usable activity stays available even when another activity is depleted. The native system still handles use configuration and final consumption checks, including formula costs.

All assignment and resource pickers share searchable, collapsible groups and activation filters. Inventory adds Equipped and Can Use; spells add Concentration, Prepared, and Can Cast; features add Can Use. Spell groups follow spell level. Inventory and feature groups honor existing Tidy5e custom section names when present, without requiring Tidy5e. Custom-section pickers provide Items, Spells, and Features tabs with the same controls. Sort by name or sheet order.

## Activity groups and custom sections

With Midi-QOL active, the bar omits system rider activities, CPR hidden activities, and Midi automation-only activities from manual choices. These remain on the item so automation can execute them. A sole manual activity runs directly through its native workflow. Chromatic Orb therefore opens its casting workflow while Command retains its command choices.

Click an item with multiple available activities to open an icon grid immediately above its slot. Choose an activity to run its normal D&D/Midi workflow. The activity-choice dialog is replaced by this grid; normal use, consumption, attack, and damage prompts still work. Each activity has its own tooltip, activation cost, and limited-use badge. Escape, clicking outside, or clicking the parent item again closes the grid. Arrow keys move between activities.

In Build mode, added section headers have a pencil to open their settings and an eye-slash to hide the section on this character. The three built-in sections have neither control. For a shared section, the GM pencil opens world defaults; players open their personal visibility settings. Hiding never removes assignments.

In **Game Settings → BG3 Combat Bar**, open **Global Default Sections** as GM to create shared sections for every character. Turn off **Show** to stage or hide a section. Open **Global Custom Sections** to create personal global sections or hide individual GM defaults for yourself. A default hidden by the GM stays hidden for everyone until the GM shows it again. Both dialogs apply changes immediately when saved, without reloading.

New sections accept features, spells, weapons, and inventory items together. Use the usual slot picker or drag and drop. They support the same ten pages, row controls, Build/Play modes, section rearrangement, and smooth divider resizing as the built-in sections. Hidden sections retain their assigned items and widths.

Shared definitions are world settings; personal definitions and visibility overrides are saved on the Foundry user. Character definitions and visibility overrides use `flags.bg3-combat-bar.characterSections` on the represented actor, or on an unlinked token with a custom override. Slot assignments and named groups remain in the same layout owner's layout flag, with distinct section IDs so players' personal sections do not overwrite one another. Layout version 3 preserves existing pages and loadouts during migration.

## Character preferences and slot groups

Enter Build mode and click the cog under **Preferences**, beside **Rows +**. Add character sections here, or hide global sections for this character. These preferences belong to the represented actor by default. An unlinked token with a custom bar has its own preferences. Existing settings-menu sections remain global. Saving applies immediately without reloading.

Build mode immediately enables slot selection; opening or saving Preferences is not required. Assignable slots have red outlines; click to select them in green. Right-click a selected slot for **Assign Item…**, **Group**, **Ungroup**, **Send To…**, **Remove**, or **Clear Selection**. **Enter Play Mode** returns to normal item use. The mode button at the bottom switches between Play and Build; Preferences contains only its settings cog.

Groups are rectangular blocks within one section, including empty slots. Select the block, choose Group, type its title, and press Enter. Existing groups can be dragged in either mode. Replacing another group requires Build mode. Groups have double borders and centered headings. Adjacent groups receive contrasting colors, including groups on consecutive rows. A group starting below the first row inserts room for its title without changing slot positions. Click its pencil in Build mode to rename it; Escape cancels a title edit. Drag any assigned member to move the whole group. In Build mode, dragging a selected icon moves the entire selection, which can span sections.

**Send To…** moves the selected icons and groups to another of the ten pages, keeping their section, row, and column. A replacement dialog lists any icons that would be displaced and requires confirmation. Cancel leaves both pages unchanged. Incoming individual icons can replace a group member without removing that group's title or other members.

Drop an assigned icon outside the bar to remove its assignment, in either mode. A grouped icon removes the whole group; a Build-mode selection removes all selected assignments. **Remove** in the context menu does the same. Character-sheet items are never deleted. Canceling a drag with Escape leaves assignments intact.

## Token name, movement, and sight

In Build mode, edit the name above the portrait and press Enter (Escape cancels). An unlinked token changes only its token name. A linked token prompts for **Token Name** or **Actor Name**, with Cancel available. Token Name changes only the selected scene token; Actor Name changes the character sheet name. The portrait label follows the token name.

Small **Movement Type** and **Sight Type** buttons appear above **Skills and Saving Throws** when more than one option is available. Movement uses the actor's available speeds and changes Foundry's native token movement action. This selector requires Foundry v14; v13 has no native movement-action selector.

Sight offers normal sight in lit areas, available darkvision, and the token's configured visual preset. Additional senses such as blindsight are independent toggles. These controls update only the selected token. **Automatic Sight** restores its original configuration and resumes system defaults. D&D 6's automatic actor-sense synchronization is supported without changing actor senses or the world's synchronization setting. Editing sight directly through Token Configuration clears the bar's override.

Item tooltip descriptions use the full card width below the header. Section settings keep their Show checkbox separate from the trash button, including when Improved Settings is installed.

## Active effects

Active effects align with the top-right corner of the shared items and controls frame. The default docked scale is 50%, giving 25-pixel icons with proportionate borders and badges. Tooltip text keeps its configured size. Icons fill one row, then a second row; only overflow beyond both rows widens the bar. The resource frame keeps a gap from the icons, including its upper class-resource tier. Removing effects shrinks the bar again.

- Hover for the enriched description, source, remaining duration, and disabled/passive state.
- Double-click to enable or disable; Ctrl/Command-double-click opens the native effect editor.
- Right-click to cancel through Foundry's confirmation dialog. GMs can Shift-right-click to cancel immediately.
- Applicable item enchantments appear alongside actor effects. Suppressed effects are hidden. On v14, Never Show icons are hidden and Always Show overrides the passive/disabled filters. On v13, which has no native icon-visibility field, the passive/disabled filters apply to all effects.

Settings include personal visibility, base icon size, docked icon scale, tooltip font size, vertical gap and right inset, plus world-wide passive/disabled filters and player interaction permission. Changes apply without reloading. Players can only modify effects they own, and the GM can disable player interaction.

Visual Active Effects is optional. When active, its matching settings govern the dock, and its standalone panel is hidden while the combat bar is shown. Switching to macros or hiding the bar restores that panel. Position offsets apply relative to this bar. The `visual-active-effects.createEffectButtons` and `visual-active-effects.prepareActiveEffectContext` hooks support extension buttons and tooltip content.

The behavior was independently implemented against [Visual Active Effects 14.0.3](https://git.gay/Zhell/visual-active-effects). Its source files and artwork are not bundled.

## Development

`npm run check` checks JavaScript syntax. `npm test` runs model and storage tests. `npm run build` creates the ZIP in `dist`. There are no runtime dependencies or build-time package installs.

`tools/fixture.js` and `tools/live-tests.js` are local-only test scripts excluded from the distribution. They create and exercise marked test documents in the local test world. They refuse to run on a remote hostname.

Implementation references: [Argon D&D integration](https://github.com/theripper93/enhancedcombathud-dnd5e), [Foundry v14 API](https://foundryvtt.com/api/v14/), and the [2024 D&D rules glossary](https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary). Argon was consulted for system API usage; its source and artwork are not bundled.
