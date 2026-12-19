'use client';

import { Search } from 'lucide-react';
import type { FilterState, GroupedFormats } from '@/lib/types';

interface Props {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  availableFormats: GroupedFormats;
  formatCounts: Map<string, number>;
}

function FormatCheckbox({ format, count, filters, onFiltersChange }: {
  format: string;
  count: number;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
}) {
  const isChecked = !filters.excludedFormats.includes(format);
  const id = `format-${format.replace(/\s+/g, '-').toLowerCase()}`;
  return (
    <div className="flex items-center">
      <input
        type="checkbox"
        id={id}
        checked={isChecked}
        onChange={(e) => {
          const newExcluded = e.target.checked
            ? filters.excludedFormats.filter((f) => f !== format)
            : [...filters.excludedFormats, format];
          onFiltersChange({ ...filters, excludedFormats: newExcluded });
        }}
        className=""
      />
      <label htmlFor={id} className="pl-3 py-2 cursor-pointer">{format} <span className="text-grey">[{count}]</span></label>
    </div>
  );
}

const btnClass = 'min-h-8 text-base underline hover:text-brand focus:outline-2 focus:outline-brand text-grey';

export default function SearchAndFilter({ filters, onFiltersChange, availableFormats, formatCounts }: Props) {

  const groups: { label: string; formats: string[] }[] = [
    { label: 'GOV.UK organisations', formats: availableFormats.govUk },
    { label: 'English councils', formats: availableFormats.englishCouncil },
    { label: 'Other', formats: availableFormats.other },
  ].filter((g) => g.formats.length > 0);

  const allFormats = groups.flatMap((g) => g.formats);

  const selectGroup = (formats: string[]) =>
    onFiltersChange({ ...filters, excludedFormats: filters.excludedFormats.filter((f) => !formats.includes(f)) });

  const deselectGroup = (formats: string[]) =>
    onFiltersChange({ ...filters, excludedFormats: [...new Set([...filters.excludedFormats, ...formats])] });

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="search" className="block text-xl font-bold mb-2">
          Search by organisation name
        </label>
        <div className="relative max-w-2xl">
          <Search aria-hidden="true" className="absolute top-3 left-3 pointer-events-none" />
          <input
            id="search"
            type="search"
            value={filters.searchQuery}
            onChange={(e) => onFiltersChange({ ...filters, searchQuery: e.target.value })}
            className="w-full pl-11 pr-2 h-12 text-base sm:text-lg border-2 border-ink rounded-none"
          />
        </div>
      </div>

      <details>
        <summary className="w-fit py-1 text-lg cursor-pointer select-none text-brand underline">Filter by organisation type</summary>
        <div className="mt-3 pl-4 border-l-4 border-mid-grey">
        <div className="mb-3 flex gap-3">
          <button type="button" className={btnClass} onClick={() => selectGroup(allFormats)}>
            Select all
          </button>
          <button type="button" className={btnClass} onClick={() => deselectGroup(allFormats)}>
            Deselect all
          </button>
        </div>
        <fieldset className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <legend className="sr-only">Organisation types</legend>
          {groups.map(({ label, formats }) => (
            <div key={label}>
              <div className="flex flex-wrap items-baseline gap-x-3 mb-1">
                <p className="text-sm font-semibold text-grey">{label}</p>
                <button
                  type="button"
                  className={btnClass}
                  onClick={() => selectGroup(formats)}
                  aria-label={`All ${label} types`}
                >
                  All
                </button>
                <button
                  type="button"
                  className={btnClass}
                  onClick={() => deselectGroup(formats)}
                  aria-label={`None of the ${label} types`}
                >
                  None
                </button>
              </div>
              <div className="space-y-2">
                {formats.map((format) => (
                  <FormatCheckbox
                    key={format}
                    format={format}
                    count={formatCounts.get(format) ?? 0}
                    filters={filters}
                    onFiltersChange={onFiltersChange}
                  />
                ))}
              </div>
            </div>
          ))}
        </fieldset>
        </div>
      </details>
    </div>
  );
}
