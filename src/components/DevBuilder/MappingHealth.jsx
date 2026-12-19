import React, { useState } from 'react';
import {
  BUILDER_DATABASES,
  BUILDER_MAPPINGS,
  validateStaging,
  validateStagedItem,
} from '../../pages/devBuilder/builderMappings';

export function MappingHealth({
  audit,
  stagedUpdates,
  setStagedUpdates,
  databases = BUILDER_DATABASES,
  existingMappings = BUILDER_MAPPINGS,
}) {
  const [repairIds, setRepairIds] = useState({});
  const stagedCount = ['characters.json', 'weapons.json'].reduce(
    (total, file) =>
      total +
      stagedUpdates[file].filter(
        (item, index) =>
          !validateStagedItem(
            file,
            item,
            {
              ...stagedUpdates,
              [file]: stagedUpdates[file].filter((_, i) => i !== index),
            },
            databases,
            existingMappings
          )
      ).length,
    0
  );

  return (
    <section className="mb-6 bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h2 className="text-sm font-semibold text-[var(--text)]">
          HoYoLAB Mapping Health
        </h2>
        <span
          className={`text-xs font-semibold ${audit.healthy ? 'text-emerald-400' : 'text-amber-400'}`}
        >
          {audit.healthy ? 'Healthy' : 'Needs attention'}
        </span>
      </div>
      <table className="w-full text-xs text-left text-[var(--muted)]">
        <thead>
          <tr>
            <th>Category</th>
            <th>Total</th>
            <th>Mapped</th>
            <th>Missing</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(audit.categories).map(([category, report]) => (
            <tr key={category} className="border-t border-[var(--border)]">
              <th className="py-2 capitalize font-medium text-[var(--text)]">
                {category}
              </th>
              <td>{report.total}</td>
              <td>{report.mapped}</td>
              <td
                className={
                  report.missing.length
                    ? 'text-amber-400 font-bold'
                    : 'text-emerald-400'
                }
              >
                {report.missing.length}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-[var(--muted)]">
        {audit.travelerVariants.length} Traveler variants via two avatar IDs.{' '}
        {audit.exclusions.length} Manekin IDs excluded. {stagedCount} staged
        mapping(s) pending export.
      </p>
      {!audit.healthy && (
        <details className="mt-3 text-xs">
          <summary className="cursor-pointer text-amber-400">
            View database issues and repair missing mappings
          </summary>
          {audit.errors.map((error) => (
            <p key={error} className="text-red-400 mt-2">
              {error}
            </p>
          ))}
          {Object.entries(audit.categories).flatMap(([category, report]) =>
            report.missing.map((id) => {
              const filename = `${category}.json`;
              const key = `${category}:${id}`;
              const record = databases[filename].find(
                (item) => item?.id === id
              );
              const stagedIndex = stagedUpdates[filename].findIndex(
                (item) => item?.id === id
              );
              const stagedError =
                stagedIndex === -1
                  ? null
                  : validateStagedItem(
                      filename,
                      stagedUpdates[filename][stagedIndex],
                      {
                        ...stagedUpdates,
                        [filename]: stagedUpdates[filename].filter(
                          (_, index) => index !== stagedIndex
                        ),
                      },
                      databases,
                      existingMappings
                    );
              const entry = {
                id,
                name: record?.name || id,
                hoyolabId: repairIds[key]?.trim() || '',
                mappingOnly: true,
              };
              const next = {
                ...stagedUpdates,
                [filename]: [...stagedUpdates[filename], entry],
              };
              const error = validateStaging(
                next,
                databases,
                existingMappings,
                filename
              );
              return (
                <div
                  key={key}
                  className="mt-2 border-t border-[var(--border)] pt-2"
                >
                  <p className="font-semibold text-[var(--text)]">
                    {entry.name} ({id})
                  </p>
                  {stagedIndex !== -1 ? (
                    stagedError ? (
                      <p className="text-amber-400">
                        Staged entry needs attention. {stagedError} Edit or
                        remove it in the staging manager.
                      </p>
                    ) : (
                      <p className="text-emerald-400">Mapping repair staged</p>
                    )
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2 mt-1">
                        <input
                          aria-label={`HoYoLAB ID for ${id}`}
                          inputMode="numeric"
                          value={repairIds[key] || ''}
                          onChange={(event) =>
                            setRepairIds((previous) => ({
                              ...previous,
                              [key]: event.target.value,
                            }))
                          }
                          placeholder="Verified numeric ID"
                          className="flex-1 min-w-0 rounded-lg px-2 py-1 bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
                        />
                        <button
                          disabled={Boolean(error)}
                          onClick={() => setStagedUpdates(next)}
                          className="rounded-lg px-2 py-1 border border-[var(--border)] text-[var(--gold)] disabled:opacity-40"
                        >
                          Stage repair
                        </button>
                      </div>
                      {error && <p className="text-red-400 mt-1">{error}</p>}
                    </>
                  )}
                </div>
              );
            })
          )}
        </details>
      )}
    </section>
  );
}
