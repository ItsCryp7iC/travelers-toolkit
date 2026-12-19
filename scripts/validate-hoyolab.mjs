import fs from 'node:fs';
import {
  auditHoyolabMappings,
  parseDatabaseJson,
} from '../src/utils/hoyolabIntegrity.js';

try {
  const read = (filename) =>
    parseDatabaseJson(
      fs.readFileSync(
        new URL(`../src/data/${filename}.json`, import.meta.url),
        'utf8'
      ),
      filename
    );
  const audit = auditHoyolabMappings({
    characters: read('characters'),
    weapons: read('weapons'),
    travelers: read('traveler'),
    mappings: read('hoyolabMap'),
  });
  for (const [category, report] of Object.entries(audit.categories)) {
    console.log(
      `${category}: ${report.total} total, ${report.mapped} mapped, ${report.missing.length} missing`
    );
    for (const id of report.missing) console.error(`  Missing: ${id}`);
  }
  console.log(
    `Traveler: ${audit.travelerVariants.length} element variants via two gender IDs`
  );
  console.log(
    `Intentional exclusions (Manekin): ${audit.exclusions.join(', ')}`
  );
  console.log(`Invalid targets: ${audit.violations.invalidTargets}`);
  console.log(`Conflicting mappings: ${audit.violations.conflictingMappings}`);
  console.log(
    `Duplicate database IDs: ${audit.violations.duplicateDatabaseIds}`
  );
  console.log(`Invalid numeric IDs: ${audit.violations.invalidNumericIds}`);
  for (const error of audit.errors) console.error(error);
  console.log(
    `${audit.errors.length} integrity violations (excluding missing mappings).`
  );
  if (!audit.healthy) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
