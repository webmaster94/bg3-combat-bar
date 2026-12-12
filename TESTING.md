## 0.1.21 macros, flexible drops, sheet shortcuts, and rendering

110 automated tests passed with concurrency capped at four. New coverage includes macro storage, permission checks and execution context, slot swaps and grouped moves, per-user drop restrictions, sheet routing for linked actors and custom token bars, reserved and clipped slots, and refresh and effect cleanup scope.

Local UI checks used an isolated copy of the test world on Foundry 14.369 and D&D 6.0.6. Dropped a script macro onto Features, ran it with the displayed actor, token, speaker, and click event, and dragged it to Spells. With unrestricted drops enabled a trinket could be put into Features, while the picker still listed only features and provided a separate searchable Macros tab. The native inventory context menu sent a trinket to a free slot. Dragging a divider exposed new interactive slots. Collapse and full expansion also passed.

In headless Chromium with software rendering, the two-row Monk / Wizard bar with five grids and ten occupied slots rendered 50 slot buttons, down from 362 in 0.1.20. Each timing measured a synchronous bar render followed by a layout read, discarding five warmups and taking the median of 23 samples. Median time went from 98.9 ms to 12.6 ms. This local comparison excludes asynchronous effect enrichment and does not predict campaign frame rates.

## 0.1.19 shared bars for unlinked creatures, October 10, 2026

Unlinked tokens now read and edit a layout on their represented Actor by default. Build mode exposes Customize This Token / Use Shared Bar with a Shared/Custom indicator. A custom bar stores an independent token snapshot, including section preferences; returning to shared retains the saved override. Legacy token bars seed only an empty actor template and remain available as overrides.

The shared layout is separate from the runtime TokenDocument. Actions, spell slots, HP, native item uses and equipment, page/mode selection, and custom-counter values stay per creature. Runtime-only edits avoid writing the shared template. Counter IDs preserve identity through shared definition edits. Dropping a represented-Actor item resolves to the selected token's own item copy.

**99 tests pass**, including twelve new regressions for cross-scene sharing, override isolation and restoration, shared section visibility, action/HP/slot/custom-counter isolation, distinct same-named counters, independent equipment, concurrent shared edits, non-destructive and idempotent legacy migration, Build-only controls, pending source changes, and disabled action enforcement. Existing movement refresh regressions pass. The older reaction test fixture now supplies the settings getter required by the previously added enforcement setting.

Syntax and whitespace checks pass. No live-world migration or Forge deployment was performed for this change; regression tests exercise the actual state and bar-control code with document storage doubles.

## 0.1.18 contextual section control, September 28, 2026

Collapse and Expand now share one 14px-high control area. Expanded and partially open sections show only Collapse; zero-width sections show only Expand. The same collapsed class drives the control during divider dragging and after saved layout updates. Existing click behavior is retained.

All 87 tests and syntax checks pass. Local Foundry UI verification covered all collapsed sections (one visible Expand control each), full Items expansion to 526px (only Collapse), partial width 518px (only Collapse), and double-click collapse to zero (only Expand). No BG3 errors were logged.

## 0.1.17 collapsible sections, September 28, 2026

Sections now support zero-width grids with compact vertical-label rails below the heading row. Double-click the left arrow to collapse; one click on the right arrow below it fully expands the twelve-column grid. Fixed Actions remain visible when Features is collapsed. Controls and dragging work in Build and Play, and hidden grids are inert.

Five regressions cover persisted zero widths without loss of page/group/resource data, collapsing against a full neighbor, keeping collapsed neighbors closed while resizing, all-section collapse/expansion in Play, and mouse double-click versus single-click/keyboard activation. All **87 tests** pass, including the movement-refresh regressions. Syntax and whitespace checks pass.

Local Foundry 14.360 / D&D5e 5.3.3 UI validation:

- Single-clicking Collapse left width unchanged; double-clicking reduced it to zero.
- Collapsed Features, Spells, Items, and a custom section together; all four rails stacked compactly with vertical labels, while Actions stayed available. Rails began exactly below the headers.
- One-click expansion restored Features to 526px, including its two assigned icons and three named groups; neighboring sections remained collapsed.
- Confirmed collapse in Play and persisted zero widths after a client reload.
- Dragged an Items rail open to 60px and back to zero; all other sections remained collapsed. No BG3 errors were logged.

## 0.1.16 dynamic section-dialog sizing, September 28, 2026

Final campaign validation of 0.1.15 confirmed the checkbox no longer overlapped the trash button, no horizontal overflow remained, and Improved Settings controls were hidden in section rows. It also exposed an existing sizing issue: adding a row left the dialog at its original height and clipped its footer.

Both global and character section editors now recalculate their native ApplicationV2 height after adding or removing rows. Local UI check: adding a row grew the dialog from 432.33px to 472.33px, with Save/Cancel inside the window; removing it restored 432.33px. Test changes were canceled. All 82 automated tests and syntax checks pass.

## 0.1.15 HUD controls, names, movement, and sight, September 28, 2026

Validation: **82 automated tests** pass; syntax, whitespace, and package build checks pass.

Play divider keyboard regression failed before the fix (width stayed 262 instead of becoming 270), then passed after removing the lock guard. Mouse dividers and the whole-bar drag handle now operate in Play. Up advances pages; down decrements with wrapping. Mode icons show the destination; the extra Play button under Preferences is removed.

Token names are editable in Build. Linked tokens require Token Name / Actor Name / Cancel; unlinked tokens update only their token. Regression checks assert which native document receives the update and preserve separation from the actor. Adjacent groups use contrasting, deterministic colors.

Inspected the Forge settings dialog read-only and reproduced its overlap with a temporary, unsaved section row. Improved Settings inserted favorite/copy/reset/scope controls into the Show label, pushing its checkbox onto the trash button. The fix scopes out those injected controls within this editor and constrains each grid cell. The temporary row was canceled.

Local Foundry 14.360 / D&D5e 5.3.3 checks: correct mode artwork; no extra Play button; three adjacent groups with distinct colors; page 1 -> 2 via Up and page 1 -> 10 via Down; linked Token Name prompt and persisted token alias; Play keyboard resize followed by a pointer drag from width 182 to 211.41; movement choice persistence; normal-sight selection and Automatic Sight restoration. Tooltip description measured 361px inside a 365px card, using the available width below its header.

Sight compatibility uses D&D 6.0.5's published `_applySenseVision` preparation boundary, chaining native behavior via libWrapper when available (a wrapper otherwise), and reapplying only the token's explicit sight choice. Tests reproduce automatic sense-derived vision overriding native fields, confirm actor senses stay intact, retain unrelated detection modes, and handle both v13 array and v14 object schemas. Manual Token Configuration releases the override. Movement reads both D&D 5 speed fields and D&D 6 speed maps; v13 omits the unsupported movement-action selector.

## 0.1.14 Build/Play modes and conditional Spells section, September 28, 2026

Build replaces unlocked mode; Play replaces locked mode. The existing saved flag remains compatible. Original gold hammer-and-saw and play SVGs identify the current mode. Play restores left-click use, empty-slot assignment, right-click assign/replace/clear, slot drops, individual swaps, complete-group moves, and resource add/change/remove/drop. There is no extra removal icon. Structural group operations and section configuration remain in Build. Play refuses a group move that would dismantle another group.

The Spells section now depends on actual spellcasting classes, slot capacity, owned spell items, or Cast activities linked to spells. A casting ability alone is insufficient: the native D&D class data can set one on a noncaster. Depleted slots/charges and unprepared spells still retain the section. Hiding affects presentation only; saved page assignments, group metadata, widths, and order remain intact.

Validation: **74 automated tests** pass, including new mode click/drop/resource tests and four spell-section visibility/persistence tests. Syntax and whitespace checks pass.

In the isolated Foundry **14.360 / D&D5e 5.3.3** world:

- Inspected both mode icons and switched from Build to Play.
- Right-clicked a Play item, cleared its slot, then left-clicked the empty slot and assigned a potion.
- Dragged the two-member Techniques group to the second row while in Play; both icons and its title moved, with no rename pencil visible.
- Added a feature through the resource-strip + picker, then right-clicked and removed that tracked resource, all in Play.
- Confirmed Spells is absent on an ordinary monk and a noncaster with Metamagic Adept, while remaining visible on the monk/wizard and sorcerer. Switching characters updates visibility without a reload.

Existing movement, resource, and compatibility regressions still pass. No new v13 or Midi-QOL live run was performed. Forge and existing campaign clients were not modified or reloaded.

## 0.1.13 unlock selection fix, September 28, 2026

The lock flag and the editor's active flag were independent. Unlocking changed only the lock flag, so the real slot handlers still opened the picker or used items until the user separately chose Save & Edit Slots in Preferences.

`node --test tests/unlock-mode.test.js` reproduced the reported behavior before the fix: an empty click and right-click opened the picker (two calls), and an already-unlocked character also opened it on click. These tests call the real lock command, editor synchronization, and bound slot handlers, with document storage and picker/use boundaries stubbed.

Selection now follows the persisted lock state on every render. Unlocking, initial load, and character switches enable it directly. Preferences has no separate edit-mode action. The selection menu includes Assign Item for the clicked slot; Finish Editing from either control locks the bar and restores normal item use.

All **64 tests** pass, including four new regressions for unlock selection/context menus, initial unlocked state and redraws, Assign Item, and finishing/re-entering editing. Syntax and whitespace checks pass.

In the isolated Foundry **14.360 / D&D5e 5.3.3** world, verified immediate editing on load; lock then unlock without opening Preferences; selecting empty and occupied slots together; the right-click menu; assigning a potion to the clicked empty slot; and Finish Editing locking the bar and clearing selection. Preferences now shows only Save Preferences and Cancel. No Forge installation or existing campaign client reload was performed. v13 UI was not rerun for this small state-handling change.

## 0.1.12 character sections and slot groups, September 21, 2026

`npm test`: **60 passing tests**, including 11 new group/editor/character-section checks and all eight movement-refresh regressions. `npm run check` and `git diff --check` pass.

The new regressions cover linked-actor and unlinked-token section isolation, per-character global visibility, rectangular selection validation, group persistence, overlapping moves without icon loss, Send To relative positions and collision planning, affirmative/canceled confirmations, retaining a destination group's title when replacing one member, lower-row title spacing, and grouped drag-off removal while locked. Drag cancellation leaves assignments intact; removing assignments does not call sheet-item deletion.

Live validation used isolated copies of the local test world on Foundry **13.351** and **14.360**, both with D&D5e **5.3.3** and without Midi-QOL. Existing campaign clients and Forge were not reloaded or modified.

- Created a character section through Preferences; it appeared immediately after Save & Edit Slots, without reloading. Switching to another character removed that section from view.
- Selected two icons (red to green), opened the context menu, grouped them, entered a title, and committed it with Enter. Verified the double border and centered title in both Foundry generations.
- Dragged a grouped pair to the second row; both assignments moved and the row gained title space. Sent the group to page 2; its title and row/column positions were preserved.
- Sent another icon to that occupied position. The warning named the displaced potion and its Items / row 2 / column 1 location. Closing the warning left both pages unchanged.
- Locked the bar and dragged a group onto the canvas; both assignments and the group heading disappeared. Other page assignments remained.
- Verified full-health portraits in both generations: the damage fill has computed height **0px**, and the HP-label background is neutral rather than red.
- Browser console checks reported no BG3 errors. Foundry reported the test browser's 743px viewport height as below its recommended minimum.

The feature uses existing system item workflows and does not change Midi-QOL automation. No new live Midi-QOL integration run was performed for this release.

## 0.1.11 movement refresh filtering, September 20, 2026

Diagnosis input: `movement-diagnosis-2026-09-20/FINDINGS.md`, `bg3-main.js`, and `bg3-bar-source.js`. The unconditional updateToken refresh called setContext and scheduled a full bar rebuild for placement-only updates. The supplied client profile measured roughly 30ms per render and additional Party Dock layout work; this patch does not claim a new measured client timing.

The regression command `node --test tests/refresh.test.js` reproduced 80 render calls for 80 token movement updates before the fix. After the fix, the same sequence produces zero calls. The harness loads the real main.js hooks and CombatBar context/scheduling methods, drains animation frames between updates, and spies on render at the DOM boundary. It uses fake Foundry documents rather than a connected client.

Movement-only updates include position, elevation, rotation, movement history, and region membership, in nested or flattened update form. Mixed updates retain invalidation. Other token edits remain conservatively eligible when they belong to the current token. Actor, item, and effect updates are scoped to the displayed actor, including synthetic actors and their base-actor updates. Selection and current-combat changes still invalidate, as do user assignment/section settings and the public refresh API. Duplicate controlToken refreshes were removed.

Movement effect cleanup remains a separate hook. A regression drives the real grapple cleanup: a move inside reach causes zero renders, a move outside reach deletes the grapple and causes one render through deleteActiveEffect, and subsequent movement causes none.

Eight new hook regressions also cover resources, ownership, item effects, unlinked-token state, actor relinking/replacement, fallback selection, token lifecycle, combat, settings, native activities, and rests. All **49 tests** pass with `npm test`; `npm run check` and `git diff --check` pass.

Work was prepared in an isolated Git worktree and packaged as 0.1.11 following release authorization. No Forge installation, deployment, connected-client reload, or modification of the installed GM movement macro was performed. Live campaign profiling remains a separate verification step.

## 0.1.10 Foundry v13 compatibility

Published to GitHub; the public ZIP hash matches the local build. Forge installation and campaign Module Management confirm 0.1.10 enabled on the existing v14 campaign. No BG3 errors were reported during the final campaign check.

Tested Foundry 13.351 with D&D5e 5.3.3, without Midi-QOL, in an isolated copy of the local v13 test world on port 30004. Existing campaigns and their installed system were not modified. The module can be enabled through native Module Management. The isolated server was then restarted on supported Node 22.23.2, and all three native effect compatibility checks passed again.

All nine `tools/live-tests.js` checks passed: weapon equipping, Active Effect Hide cost override, Dash movement and turn refresh, invalid shove rejection, successful shove movement, grapple application and reach cleanup, unlinked-token layout isolation, enriched item tooltip, and native spell/action consumption.

All four `tools/resource-tests.js` cases passed detection, native point consumption, and native rest recovery: Monk/Wizard, Monk, Sorcerer, and a noncaster with Metamagic Adept. Standalone reaction spend/restore passed. The item fixture confirmed preparation, higher-level slot availability, infinity, quantity plus uses, attunement warnings, and exhaustion. The activity pop-out and grouped spell picker rendered and opened correctly. Macro-bar switching worked in both directions.

`tools/compatibility-tests.js` checks both Active Effect schemas using native documents. On v13, temporary effect filtering, expiration, disable/enable, and deletion passed. The actual tooltip displayed an enriched description and remaining seconds; right-click opened the native deletion dialog and confirmed cancellation removed the icon. The v14-only icon visibility constants are optional, and v13 expiration is derived from remaining duration. Two regression tests cover these differences. All 41 automated checks and syntax validation pass.

The existing local v14.360 / D&D5e 5.3.3 / Midi-QOL world was reloaded with the changes. Its effect dock retained temporary, disabled, Always Show, and item-enchantment entries, and the enriched duration tooltip rendered correctly. No BG3 errors appeared.

## 0.1.9 manual activity choices

Published and installed on Forge. Module Management confirms 0.1.9 enabled. In Valyra Zarkannan's existing campaign bar, Chromatic Orb has no pop-out indicator and Command opens all five command choices. No campaign spell was cast and no BG3 errors were reported.

The original selector admitted any activity with canUse=true, including CPR's hidden Chromatic Orb Bounce rider. Regression tests failed on the extra menu and direct-use dispatch before the fix. The selector now respects system rider IDs, CPR hidden identifiers, Midi automation-only flags, and Midi's sole-attack/other-activity pairing. The Item's activities remain untouched for automation. Single manual choices call activity.use directly, and all-hidden items cannot reopen a manual selector.

39 automated tests and syntax checks pass. Local Foundry v14 / D&D5e 5.3.3 / Midi-QOL tests using native documents confirm Chromatic Orb has no menu chevrons and opens its Cast Spell configuration directly; Command retains Approach, Drop, Flee, Grovel, and Halt in its grid. The cast was canceled before consumption. No BG3 errors occurred in the final live run. The fixture uses CPR's rider metadata pattern and attaches references after Foundry assigns embedded activity IDs.

## 0.1.8 availability and unified pickers

Release 0.1.8 was published to GitHub; the downloaded release archive matches the local build hash. Forge installed the release, and Module Management after server restart confirms BG3 Combat Bar 0.1.8 enabled on Foundry 14.364 / D&D5e 5.3.3. No BG3 errors were reported during startup. Detailed item and picker interaction checks below were performed in the local world.

33 automated checks cover unrestricted versus resource-consuming uses, alternative activities, external and granting-item resources, attunement, preparation, depleted stacks, higher-level and Pact slots, shared picker filters, and Tidy section names, alongside the existing layout, resource, effect, and workflow checks. Syntax validation passes.

Local Foundry 14 / D&D5e 5.3.3 / Midi-QOL browser tests used native documents created by `tools/item-tests.js`. Verified unprepared spell and exhausted feature grayscale, native magical-item attunement requirements, a prepared level-1 spell available with only a level-2 slot, a cantrip infinity badge, and quantity 4 above 1/1 uses on a potion. The activity grid shows infinity for its free activity, no infinity for the charge activity, and 0/1 plus a red warning for the exhausted activity.

Custom picker tabs switch the same grouped renderer between inventory, spells, and features. Can Cast removes the unprepared spell while retaining the upcastable spell; feature search retains exhausted-use information. Header pencils open the appropriate native settings dialog. Hiding a shared section changes only personal visibility immediately; restoring it through Custom Sections returns the saved items without reloading. The base section headers have no edit/hide controls.

## 0.1.7 activity groups and custom sections

Twenty-six automated tests pass. New coverage checks custom-section migration and persistence across another player's layout save, shared staging and personal visibility overrides, mixed entry types, resizing past hidden sections, activity filtering/sorting/uses, and direct native activity invocation.

Local Foundry v14 / D&D 5e 5.3.3 with Midi-QOL checks on September 14, 2026:

- Created shared Combat Kit and personal My Favorites through their native settings dialogs. Both appeared on save, with no reload or reload prompt.
- Hid a GM default personally, restored it, then hid and restored the populated default as GM. Feature and spell assignments returned intact.
- Assigned a feature, spell, and inventory item through the mixed-type picker. Dragging the inventory item into the personal section moved it and preserved the other entries.
- Opened the three-activity Versatile Charm grid above its parent slot. Tooltips showed individual flavor, use counts, and costs. Selected Quick Step directly; its native use dialog appeared and consumed exactly one item use and one bonus action, with the pop-out closed afterward.
- Visually inspected the shared frame with both new sections and the activity grid. No BG3 module errors appeared in local browser logs.

Forge campaign confirmation: installed and enabled 0.1.7 on Foundry 14.364 / D&D 5e 5.3.3. Both section settings dialogs opened. Bardic Inspiration displayed its two available activities in a grid above its existing slot, without using the item. No BG3 errors appeared in browser logs.

A separate live player client was not used; personal-definition isolation and visibility merging are covered by automated tests. `tools/section-tests.js` creates only marked local fixtures and is excluded from the release ZIP.

## 0.1.6 effect size and frame alignment

Local browser measurements verified 25-by-25-pixel effect icons and zero difference between the dock's right edge and the shared items/control frame's right edge. Borders and duration/disabled badges scale with the icons. With the Monk/Wizard resource fixture, twenty-two effects filled two rows without expansion; twenty-five widened the bar by 108.15 pixels while retaining a 24-pixel resource gap and exact right alignment. Returning to seven effects removed expansion.

Twenty-two automated tests and JavaScript syntax checks pass. The existing preference test now also checks docked scaling with standalone and inherited VAE icon sizes, plus the personal scale override.

## 0.1.5 active effects

Twenty-two automated tests pass, including two-row capacity/expansion, effect filtering and grouping, ownership controls, optional VAE settings precedence, reactions with Midi absent, and reactions with Midi tracking disabled.

Local Foundry 14 / D&D 5e 5.3.3 checks used the marked Monk/Wizard fixture. Nine effects occupied one row without expansion; eighteen occupied two rows without expansion. Twenty-one expanded the frame by 110.15 pixels and retained a 24-pixel resource gap. Returning to seven effects removed expansion. Visual checks confirmed transparent gold icons, the continuous resource frame, disabled badges, and a distinct item-enchantment border.

Exercised enriched descriptions, source and duration text, extension tooltip buttons, double-click disable/enable, Ctrl-double-click native configuration, right-click confirmed deletion, and GM Shift-right-click immediate deletion. Passive, Never Show, and hook-vetoed effects were hidden; Always Show and applicable item enchantments appeared. No BG3 errors appeared in browser logs.

VAE settings inheritance and player permission gating are covered by automated tests. A simultaneous live VAE installation and a separate player client were not exercised for this release. Existing Midi-disabled live reaction checks remain documented below. `tools/effect-tests.js` provides repeatable local fixtures and is excluded from release ZIPs.

# Verification

## 0.1.4 spell-slot controls and headings

Seventeen automated tests pass. The new test checks serialized spell-slot clicks, empty/full limits, independent Pact Magic slots, and rejection of missing or invalid pools. Live local UI checks restored a level-one slot from 0/4 to 1/4, then spent it back to 0/4. DOM measurements confirmed that the Actions and Features headings align with the left edges of their corresponding grids. Visual inspection confirmed the shared resource frame and split headings.

## 0.1.3 reactions and class resources

Sixteen automated tests cover resource detection, prepared uses, legacy Ki/actor resources, feat-granted points without spellcasting, reaction refresh at the actor's own turn across round boundaries, and Midi reaction authority without double consumption.

Local Foundry v14 build 360 / D&D5e 5.3.3 tests passed for four marked fixtures: Monk 6 / Wizard 3, Monk 8 with Ki, Sorcerer 20, and Fighter 4 with Metamagic Adept. Each passed resource detection, native feature use, and native short- or long-rest recovery. The fixture class-point maxima use class-level formulas, except the feat's two-point pool. Visual checks confirmed red monk pips above spell slots, a compact noncasting monk row, twenty pink sorcery pips above nine slot levels, and purple feat-granted pips without spell slots. The final upper frame fits the class-point row rather than spanning the lower resource strip. DOM measurements confirmed the two tiers have the same horizontal center. A single SVG outline surrounds both tiers without an internal gold seam. Class-point pips are circles; spell-slot pips remain diamonds.

With Midi reaction tracking temporarily enabled, live checks passed for bar spend/restore, external Midi reaction consumption, and a native reaction activity consumed exactly once. The original Midi settings were restored. With Midi reaction tracking disabled, the bar's own spend/restore also passed.

The native settings dialog saved world-wide outside-combat visibility and personal scale without reloading. A slider change from 0.85 to 0.6 changed the rendered scale immediately; 0.85 and combat-only visibility were restored afterward. One Foundry CombatTracker render error occurred while the new test encounter was being created; it did not prevent the resource or reaction checks. The existing viewport-height warning also remains unrelated to this module.

`tools/resource-tests.js` creates the four local fixtures and provides the native-use/rest and Midi checks. It refuses remote execution and is excluded from release ZIPs.

## 0.1.2 fixed grids and shared frame

Eleven automated tests pass. New coverage checks migration from the original row/column layout to ten pages, fractional divider widths, conservation of adjacent section space, and preservation of assignments hidden by width or row limits.

Local browser checks verified a 20-pixel divider drag produced fractional viewport widths without changing the twelve-column grid; slot viewports use overflow clipping with no scrolling. The row controls reveal a third row and return to two, and page navigation wraps from 1 to 10 and back. Width and row settings survived reload. Native DialogV2 resource choice, item picker, custom-counter saving/removal, and skills/saves windows were exercised.

The final frame joins feature/spell/item slots, resources, and page/row controls. Portrait, weapon loadouts, end turn, and rest remain separate. Alt-click assignment and the redundant slot arrow were removed. Visual checks covered the external skills button, internal dividers, control alignment, and resource crown.

## 0.1.1 interface fixes

The tooltip regression test failed before the fix when the prior slot's leave timer canceled the next slot's open timer. It passes after canceling that timer on entry and invalidating stale descriptions. Nine automated tests pass, including this regression.

Local browser checks covered consecutive item/spell tooltips, feature picker labeling, feature and item resource selection, spell resource eligibility guidance, live border dragging from six to four columns, and persisted widths after reload. Visual inspection confirmed the portrait name position, centered resource strip, centered end-turn control, and increased control spacing.

## Initial release

Verified on September 12, 2026 in the local Foundry v14 test world with D&D 5e 5.3.3 and Midi-QOL 14.0.12.1 active.

- JavaScript syntax check passed.
- Eight model/storage tests passed.
- Nine live integration checks passed: weapon equipment changes, transferred Hide cost effect, Dash and turn expiration, invalid push destinations, automatic movement after an NPC's failed shove save, grapple application and removal, unlinked-token independence, enriched tooltip content, and spell-slot/action consumption.
- Browser checks covered the gold/dark bar, damaged portrait, skills/save panel and native saving throw, filtered assignment picker, page creation/switching, icon rearrangement, locking, macro-bar swap and return, native short-rest dialog, and shove destination overlay. A successful NPC save correctly prevented the push.

The live tests use marked local fixtures and refuse remote execution. A separate player/GM session was not exercised; active-player saving throw requests still need a multiplayer session check. Narrative Hide requirements and unusual monster abilities have the limits described in README.md.

Forge campaign verification: imported and enabled 0.1.0 on Foundry 14.364 / D&D 5e 5.3.3 with Midi-QOL and the existing module set active. Verified a player character's portrait, health, spell-slot resources, actor spell picker, disabled end-turn control outside combat, macro-bar swap, and return control. No BG3 module warnings or errors appeared in the browser logs. Restored the default combat-only visibility after previewing. No campaign items were assigned or used during this check.
