# HoYoLAB mapping maintenance

## How identity works

HoYoLAB character sync reads `basic.id` (avatar ID) and `basic.weapon.id` (canonical weapon ID) in `backend/hoyolab_character_sync.py`. The frontend converts those numeric identifiers to Toolkit internal IDs through `src/data/hoyolabMap.json`. The existing reconciliation logic uses that canonical identity to compare progression and resolve tracked weapon instances. Keep the numeric ID and the internal ID distinct. Traveler avatar IDs `10000005` and `10000007` both map to `Traveler`; the API element selects one of the seven entries in `traveler.json`. Manekin (`10000117`) and Manekina (`10000118`) are intentionally ignored because they do not use standard character planning progression.

## Verify IDs before entering data

1. Consult the current game-data revision in [genshin-db-dist](https://github.com/theBowja/genshin-db-dist), using the English character or weapon data and its `id` field.
2. If the upstream distribution trails the patch, use a release game-data record on [Gachabase](https://gi.gachabase.net/) or [Irminsul](https://irminsul.gg/genshin/). Check the entity's exact name, type and numeric ID. A sanitized HoYoLAB sync response can also confirm `id` and `weapon.id` directly.
3. Do not use wiki article IDs, equipment instance UUIDs, or IDs inferred from release sequence. Leave uncertain IDs unstaged until verified. Never share personal HoYoLAB credentials or unsanitized account records.

## Version 7.3 audit

The existing map was cross-checked against the original pinned genshin-db-dist revision `371c228cabc9e182995919e595d67409823a0bbe` and the newer revision [`db37a96e1dac3f56d0e6f015c4ff4f87c25577cd`](https://github.com/theBowja/genshin-db-dist/tree/db37a96e1dac3f56d0e6f015c4ff4f87c25577cd). All 120 existing standard-character and 251 weapon associations agreed with the source. There were no invalid targets, duplicate numeric keys, duplicate database IDs, or unintended aliases. Traveler's two IDs are intentional, with seven element variants outside the standard-character count. No legacy or obsolete mapping targets were found. The newer upstream also contains four weapon IDs outside the curated Toolkit weapon database: Exaiphanes Blade (`11521`) and three Prized Isshin Blade records (`11419`, `11420`, `11421`). They have no canonical target and remain safely unmapped. If their canonical records are added in a future patch, validation will require mappings for those records.

| Category                                                | Before                        | After          |
| ------------------------------------------------------- | ----------------------------- | -------------- |
| Standard characters                                     | 120/124 mapped, 4 missing     | 124/124 mapped |
| Traveler                                                | 7/7 variants via 2 avatar IDs | Preserved      |
| Weapons                                                 | 251/255 mapped, 4 missing     | 255/255 mapped |
| Invalid targets/conflicting IDs/duplicate canonical IDs | 0                             | 0              |
| Manekin exclusions                                      | 2                             | 2              |

The following verified mappings were added. The newer pinned distribution includes Mitya, Valeriy and Starsealed Edict. The newer release game-data pages establish the remaining IDs.

| Internal ID      | Numeric ID | Verification                                                                                                                                                                                                     |
| ---------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mitya            | 10000136   | [genshin-db-dist revision](https://github.com/theBowja/genshin-db-dist/tree/db37a96e1dac3f56d0e6f015c4ff4f87c25577cd), [Gachabase release](https://gi.gachabase.net/characters/10000136/mitya/release?lang=en)   |
| Valeriy          | 10000137   | [genshin-db-dist revision](https://github.com/theBowja/genshin-db-dist/tree/db37a96e1dac3f56d0e6f015c4ff4f87c25577cd), [Gachabase release](https://gi.gachabase.net/characters/10000137/valeriy/release?lang=en) |
| Danica           | 10000147   | [Irminsul](https://irminsul.gg/genshin/characters/10000147), [Gachabase release](https://gi.gachabase.net/characters/10000147/danica/release?lang=en), reported HoYoLAB sync ID                                  |
| Anastasya        | 10000149   | [Irminsul](https://irminsul.gg/genshin/characters/10000149), [Gachabase release](https://gi.gachabase.net/characters/10000149/anastasya/release?lang=en), reported HoYoLAB sync ID                               |
| StarsealedEdict  | 14525      | [Gachabase release](https://gi.gachabase.net/weapons/14525/starsealed-edict/release?lang=en), genshin-db-dist revision                                                                                           |
| Silverdawn       | 15517      | [Irminsul](https://irminsul.gg/genshin/weapons/15517)                                                                                                                                                            |
| TorrentsOfSpring | 12517      | [Irminsul](https://irminsul.gg/genshin/weapons/12517), [Gachabase release](https://gi.gachabase.net/weapons/12517/torrents-of-spring/release?lang=tr)                                                            |
| BlazingLionfang  | 12438      | [Irminsul](https://irminsul.gg/genshin/weapons/12438), [Gachabase](https://gi.gachabase.net/weapons/12438/blazing-lionfang/beta?lang=en)                                                                         |

## Patch update workflow

1. Run `npm run validate:hoyolab` to establish the current database health. Enable **Show DB Builder** in Settings and open Database Builder.
2. Stage new materials first. Use **New Character** or **New Weapon** and enter the human-readable name, materials, rarity and type. Enter the verified numeric ID in the required HoYoLAB field. The Toolkit internal ID is still derived from the name. Use Add to Queue for bulk entry, or Stage Updates directly.
3. Check the Mapping Health panel for existing missing mappings. Expand its issues, enter a verified numeric ID next to the affected entity, and stage the repair. A repair updates only the numeric map. Open the staging manager to review names, internal IDs, HoYoLAB IDs and validation status. Edit or remove records as needed. Old staged character or weapon JSON without a numeric ID must be edited before export. In staged JSON, use a quoted digit string for `hoyolabId` (for example, `"10000149"`).
4. Generate and download `update_db.cjs` into the repository root. Keep a copy of the staged payload until the update is verified. From PowerShell in the root execute:

   ```powershell
   node .\update_db.cjs
   npm run validate:hoyolab
   git diff -- src/data
   ```

   The generated update reads and validates all affected files, rejects conflicting IDs and malformed input, prepares the complete result before writing, and replaces changed files using temporary files and original-file backups. A second execution skips identical records and mappings. Mapping metadata is stored only in `hoyolabMap.json`, separate from canonical records. The updater also handles materials and preserves release/sort ordering.

5. Generate `download_assets.cjs` as usual and follow the existing asset-copy workflow. Mapping-only repairs do not generate extra asset downloads.
6. Run the project checks:

   ```powershell
   npm run validate:hoyolab
   npm run typecheck
   npm run lint
   npm run test:run
   npm run build
   git diff --check
   npm run check
   ```

The optional historical importer `node scripts/update-hoyolab-map.mjs --check` checks the pinned upstream distribution while preserving newer verified mappings. Running it without `--check` can add verified missing matches from that distribution after integrity validation. Advance the pin deliberately when upstream publishes a new release. The local integrity checker runs offline and checks coverage, numeric format, duplicate JSON keys, database IDs, invalid targets and conflicting aliases. It cannot independently authenticate a new numeric ID against the game server.

## Troubleshooting

- An unmapped character in Needs Attention has no usable numeric mapping. Confirm its API avatar ID, check the canonical record, and stage a mapping repair if absent.
- An unmapped weapon is skipped when applying character progression. Review that row manually; existing weapon assignments are preserved unless a separate explicit weapon resolution changes them. Ambiguous tracked weapon instances require the established conflict-resolution workflow.
- If the updater reports an ID conflict, inspect the relevant canonical record and map. Do not reassign an existing identity to force an import. Correct the staged entry and regenerate the script.
- If the updater encounters a write failure, it rolls back files already replaced. If rollback itself fails it reports the retained backup path. If the process is killed or the machine loses power during replacement, inspect the `.bak` files and `.update-db.lock` in `src/data`, restore original files as needed, and remove a stale lock only after confirming no updater is running. Then rerun the integrity check and regenerated update.

## Regression baseline and updater safeguards

The test fixture `src/test/fixtures/canonical-required-ids.json` captures the audited 7.3 standard-character and weapon IDs. Tests require every baseline ID to remain in the canonical datasets and allow additional records. Review changes to this fixture deliberately when establishing a later audited baseline. Existing Traveler-specific, material-reference, and uniqueness checks continue to run. The pinned Character Builds catalog retains its independent historical 129-character and 184-role expectations. Importer tests verify the loader indexes every source record and compare canonical file bytes before and after import operations.

The upstream mapping updater preserves assignments when the pinned source lags and rejects ambiguous canonical names, duplicate upstream numeric IDs, and disagreements with existing verified assignments. The DB Builder health panel counts valid staged mappings and marks incomplete staged repairs for correction before export. Generated scripts use the same duplicate-key and mapping validation as the CLI.

## Material integrity and saved staging recovery

Every standard character requires six material references: normal boss, weekly boss, talent-book family, common-enemy family, local specialty, and ascension gem family. Every weapon requires a weapon-ascension family, elite-enemy family, and common-enemy family. Enter existing canonical top-level IDs or select display names in the appropriate form field. Family tier IDs are invalid as family references. Surrounding whitespace is trimmed. Traveler variants retain their separate rotating-talent and null world-boss schema.

Stage new materials before staging a dependent entity. Both can be exported in the same update. The Builder uses valid staged material records and existing material records to resolve dependencies. A queued material must first be staged. Editing or removing a staged material revalidates dependent records and blocks script export until the dependencies are repaired. The generated updater checks new entities against the final proposed material datasets before replacing any database file. Mapping-only and material-only scripts read only the data needed for their operations.

If saved staging contains malformed JSON, duplicate object keys, or an unsupported structure, the Builder pauses staging and preserves the original storage value. Download the raw recovery file or copy the displayed raw text before explicitly resetting saved staging. Storage read and write failures produce visible warnings. When a valid staging session cannot be persisted, keep the page open and export its in-memory work.
