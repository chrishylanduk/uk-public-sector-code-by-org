'use client';

import { CornerDownRight } from 'lucide-react';
import React, { useMemo } from 'react';
import Link from 'next/link';
import { useQueryState, parseAsString, parseAsArrayOf, parseAsStringLiteral } from 'nuqs';
import type { OrgEntry, FilterState, GroupedFormats } from '@/lib/types';
import { TYPE_ORDER } from '@/lib/type-order';
import SearchAndFilter from './SearchAndFilter';

interface Props {
  entries: OrgEntry[];
  availableFormats: GroupedFormats;
  hasUnavailableData: boolean;
}


const SORT_FIELDS = ['name', 'type', 'stars', 'active-repos', 'all-repos', 'fte', 'digitalDataFte', 'unavailable-repos'] as const;
const URL_OPTIONS = { history: 'replace', shallow: true, scroll: false } as const;

export default function OrgDirectory({ entries, availableFormats, hasUnavailableData }: Props) {
  const [q, setQ] = useQueryState('q', parseAsString.withDefault('').withOptions(URL_OPTIONS));
  const [sort, setSort] = useQueryState('sort', parseAsStringLiteral(SORT_FIELDS).withDefault('type').withOptions(URL_OPTIONS));
  const [dir, setDir] = useQueryState('dir', parseAsStringLiteral(['asc', 'desc'] as const).withDefault('desc').withOptions(URL_OPTIONS));
  const [ex, setEx] = useQueryState('ex', parseAsArrayOf(parseAsString).withDefault([]).withOptions(URL_OPTIONS));
  const [group, setGroup] = useQueryState('group', parseAsString.withOptions(URL_OPTIONS));

  const groupByParentUserSet = group !== null;
  const groupByParent = group !== null ? group !== '0' : (sort === 'name' || sort === 'type');

  const filters: FilterState = useMemo(
    () => ({ searchQuery: q, excludedFormats: ex, sortField: sort, sortDirection: dir }),
    [q, ex, sort, dir]
  );

  const setFilters = (next: FilterState) => {
    setQ(next.searchQuery || null);
    setSort(next.sortField !== 'type' ? next.sortField : null);
    setDir(next.sortDirection !== 'desc' ? next.sortDirection : null);
    setEx(next.excludedFormats.length > 0 ? next.excludedFormats : null);
  };

  const setGroupByParent = (value: boolean, userSet = true) => {
    setGroup(userSet ? (value ? '1' : '0') : (groupByParentUserSet ? (value ? '1' : '0') : null));
  };

  const formatCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of entries) {
      counts.set(entry.format, (counts.get(entry.format) ?? 0) + 1);
    }
    return counts;
  }, [entries]);

  const getAriaSortValue = (field: typeof filters.sortField): 'ascending' | 'descending' | 'none' => {
    if (filters.sortField !== field) return 'none';
    return filters.sortDirection === 'asc' ? 'ascending' : 'descending';
  };

  const getSortIcon = (field: typeof filters.sortField) => {
    if (filters.sortField !== field) {
      return <span className="ml-1 text-grey opacity-50" aria-hidden="true">↕</span>;
    }
    return filters.sortDirection === 'asc' ? (
      <span className="ml-1" aria-hidden="true">↑</span>
    ) : (
      <span className="ml-1" aria-hidden="true">↓</span>
    );
  };

  const filteredAndSorted = useMemo(() => {
    let result = [...entries];

    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      result = result.filter((entry) => entry.name.toLowerCase().includes(query));
    }

    if (filters.excludedFormats.length > 0) {
      result = result.filter((entry) => !filters.excludedFormats.includes(entry.format));
    }

    result.sort((a, b) => {
      let comparison = 0;
      switch (filters.sortField) {
        case 'type': {
          const aOrder = TYPE_ORDER[a.format] ?? 13;
          const bOrder = TYPE_ORDER[b.format] ?? 13;
          if (aOrder !== bOrder) {
            comparison = aOrder - bOrder;
          } else {
            return a.name.localeCompare(b.name); // always ascending within a type
          }
          break;
        }
        case 'name':  comparison = a.name.localeCompare(b.name); break;
        case 'stars': comparison = a.totalStars - b.totalStars; break;
        case 'active-repos': comparison = a.repoCount - b.repoCount; break;
        case 'all-repos': comparison = a.totalRepoCount - b.totalRepoCount; break;
        case 'fte':           comparison = (a.fte ?? -1) - (b.fte ?? -1); break;
        case 'digitalDataFte': comparison = (a.digitalDataFte ?? -1) - (b.digitalDataFte ?? -1); break;
        case 'unavailable-repos': comparison = (a.unavailableRepoCount ?? 0) - (b.unavailableRepoCount ?? 0); break;
      }
      return filters.sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [entries, filters]);

  const { topLevel, childrenByParent } = useMemo(() => {
    if (!groupByParent) {
      return { topLevel: filteredAndSorted, childrenByParent: new Map<string, OrgEntry[]>() };
    }

    const filteredSlugs = new Set(filteredAndSorted.map((e) => e.slug));
    const childrenByParent = new Map<string, OrgEntry[]>();
    const childSlugsWithVisibleParent = new Set<string>();

    for (const entry of filteredAndSorted) {
      if (entry.parentSlug && filteredSlugs.has(entry.parentSlug)) {
        childSlugsWithVisibleParent.add(entry.slug);
        const siblings = childrenByParent.get(entry.parentSlug) ?? [];
        siblings.push(entry);
        childrenByParent.set(entry.parentSlug, siblings);
      }
    }

    const topLevel = filteredAndSorted.filter((e) => !childSlugsWithVisibleParent.has(e.slug));
    return { topLevel, childrenByParent };
  }, [filteredAndSorted, groupByParent]);

  const handleSort = (field: typeof filters.sortField) => {
    if (!groupByParentUserSet) {
      setGroupByParent(field === 'name' || field === 'type', false);
    }
    setFilters({
      ...filters,
      sortField: field,
      sortDirection:
        filters.sortField === field && filters.sortDirection === 'desc' ? 'asc' : 'desc',
    });
  };

  const OrgCard = ({ entry, depth = 0 }: { entry: OrgEntry; depth?: number }) => (
    <div className={`border-b border-mid-grey py-3 ${depth === 1 ? 'pl-6' : depth === 2 ? 'pl-12' : depth >= 3 ? 'pl-18' : ''}`}>
      {depth > 0 && <span className="text-grey mr-1 text-sm" aria-hidden="true"><CornerDownRight size={16} className="inline" /></span>}
      <Link
        href={`/org/${entry.slug}`}
        className="text-brand underline hover:text-dark-brand focus:outline-2 focus:outline-brand font-semibold"
      >
        {entry.name}
      </Link>
      <p className="text-sm text-grey mt-0.5">{entry.format}</p>
      {(entry.fte != null || entry.digitalDataFte != null) && (
        <p className="text-sm text-grey mt-0.5">
          {entry.fte != null && <span>Total FTE: {entry.fte.toLocaleString('en-GB')}</span>}
          {entry.fte != null && entry.digitalDataFte != null && <span> · </span>}
          {entry.digitalDataFte != null && <span>Digital &amp; data FTE: {entry.digitalDataFte.toLocaleString('en-GB')}</span>}
        </p>
      )}
      <dl className="mt-1.5 text-sm flex flex-wrap gap-x-4 gap-y-1">
        <div className="flex gap-1">
          <dt className="text-grey">Stars of active repos:</dt>
          <dd className="font-semibold">{entry.totalStars.toLocaleString('en-GB')}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-grey">Active repos:</dt>
          <dd>{entry.repoCount.toLocaleString('en-GB')}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-grey">Live repos:</dt>
          <dd>{entry.totalRepoCount.toLocaleString('en-GB')}</dd>
        </div>
        {hasUnavailableData && (entry.unavailableRepoCount ?? 0) > 0 && (
          <div className="flex gap-1">
            <dt className="text-grey">Unavailable repos:</dt>
            <dd>{(entry.unavailableRepoCount ?? 0).toLocaleString('en-GB')}</dd>
          </div>
        )}
      </dl>
    </div>
  );

  const OrgRow = ({ entry, depth = 0 }: { entry: OrgEntry; depth?: number }) => (
    <tr className="border-b border-mid-grey hover:bg-light-grey transition-colors">
      <td className={`px-4 py-3 ${depth === 1 ? 'pl-10' : depth >= 2 ? 'pl-16' : ''}`}>
        {depth > 0 && <span className="text-grey mr-2" aria-hidden="true"><CornerDownRight size={16} className="inline" /></span>}
        <Link
          href={`/org/${entry.slug}`}
          className="text-brand underline hover:text-dark-brand focus:outline-2 focus:outline-brand"
        >
          {entry.name}
        </Link>
      </td>
      <td className="px-4 py-3 text-sm text-grey hidden md:table-cell">{entry.format}</td>
      <td className="px-4 py-3 text-right font-semibold">
        {entry.totalStars.toLocaleString('en-GB')}
      </td>
      <td className="px-4 py-3 text-right">{entry.repoCount.toLocaleString('en-GB')}</td>
      <td className="px-4 py-3 text-right hidden lg:table-cell">{entry.totalRepoCount.toLocaleString('en-GB')}</td>
      {hasUnavailableData && (
        <td className="px-4 py-3 text-right">
          {(entry.unavailableRepoCount ?? 0) > 0 ? (entry.unavailableRepoCount ?? 0).toLocaleString('en-GB') : <span className="text-grey">—</span>}
        </td>
      )}
      <td className="px-4 py-3 text-right">{entry.fte != null ? entry.fte.toLocaleString('en-GB') : <span className="text-grey">—</span>}</td>
      <td className="px-4 py-3 text-right hidden lg:table-cell">{entry.digitalDataFte != null ? entry.digitalDataFte.toLocaleString('en-GB') : <span className="text-grey">—</span>}</td>
    </tr>
  );

  const renderRows = (entry: OrgEntry, depth = 0): React.ReactNode => (
    <React.Fragment key={entry.slug}>
      <OrgRow entry={entry} depth={depth} />
      {childrenByParent.get(entry.slug)?.map((child) => renderRows(child, depth + 1))}
    </React.Fragment>
  );

  const renderCards = (entry: OrgEntry, depth = 0): React.ReactNode => (
    <React.Fragment key={entry.slug}>
      <OrgCard entry={entry} depth={depth} />
      {childrenByParent.get(entry.slug)?.map((child) => renderCards(child, depth + 1))}
    </React.Fragment>
  );

  return (
    <div className="space-y-4">
      <SearchAndFilter
        filters={filters}
        onFiltersChange={setFilters}
        availableFormats={availableFormats}
        formatCounts={formatCounts}
      />

      <label className="flex items-center gap-3 cursor-pointer w-fit min-h-10">
        <input
          type="checkbox"
          checked={groupByParent}
          onChange={(e) => { setGroupByParent(e.target.checked); }}
          className=""
        />
        Group sub-organisations under their parent
      </label>

      <p className="text-xl font-bold" role="status" aria-live="polite">
        {filteredAndSorted.length === entries.length
          ? `All ${entries.length} organisations`
          : `Showing ${filteredAndSorted.length} of ${entries.length} organisations`}
      </p>

      <p className="md:hidden text-sm text-grey">
        Live repositories are on GitHub. Active ones are unarchived and have had a push in the last 180 days.
      </p>

      {/* Mobile sort controls */}
      <div className="md:hidden flex items-center gap-2 text-sm">
        <label htmlFor="mobile-sort" className="text-grey shrink-0">Sort by:</label>
        <select
          id="mobile-sort"
          value={filters.sortField}
          onChange={(e) => {
            const field = e.target.value as typeof filters.sortField;
            if (!groupByParentUserSet) {
              setGroupByParent(field === 'name' || field === 'type', false);
            }
            setFilters({ ...filters, sortField: field, sortDirection: field === 'name' ? 'asc' : 'desc' });
          }}
          className="min-w-0 border-2 border-ink px-2 py-2 focus:outline-none focus:ring-2 focus:ring-brand bg-white"
        >
          <option value="type">Type (default)</option>
          <option value="name">Name A–Z</option>
          <option value="stars">Stars of active repos</option>
          <option value="active-repos">Active repos</option>
          <option value="all-repos">Live repos</option>
          {hasUnavailableData && <option value="unavailable-repos">Unavailable repos</option>}
          <option value="fte">Total FTE</option>
          <option value="digitalDataFte">Digital &amp; data FTE</option>
        </select>
      </div>

      {/* Mobile card layout */}
      <div className="md:hidden">
        {topLevel.length === 0 ? (
          <p className="py-8 text-center text-grey">No organisations match your search criteria.</p>
        ) : (
          topLevel.map((entry) => renderCards(entry))
        )}
      </div>

      {/* Desktop table layout */}
      <div className="hidden md:block overflow-x-auto xl:overflow-x-clip">
        <table
          className="w-full border-collapse"
        >
          <caption className="text-sm text-grey pb-3 text-left">
            {hasUnavailableData
              ? <><strong>Active:</strong> currently on GitHub, not archived, and pushed to within 180 days. <strong>Live:</strong> currently on GitHub. <strong>Unavailable:</strong> previously on GitHub but not currently found.</>
              : <><strong>Active:</strong> currently on GitHub, not archived, and pushed to within 180 days. <strong>Live:</strong> currently on GitHub.</>}
          </caption>
          <thead className="xl:sticky top-0 z-10">
            <tr className="bg-light-grey shadow-[0_2px_0_0_#29221f]">
              <th scope="col" className="px-4 py-3 text-left font-bold" aria-sort={getAriaSortValue('name')}>
                <button onClick={() => handleSort('name')} className="flex items-center hover:underline focus:outline-2 focus:outline-brand" aria-label="Sort by organisation name">
                  Organisation{getSortIcon('name')}
                </button>
              </th>
              <th scope="col" className="px-4 py-3 text-left font-bold hidden md:table-cell" aria-sort={getAriaSortValue('type')}>
                <button onClick={() => handleSort('type')} className="flex items-center hover:underline focus:outline-2 focus:outline-brand" aria-label="Sort by organisation type">
                  Type{getSortIcon('type')}
                </button>
              </th>
              <th scope="col" className="px-4 py-3 text-right font-bold" aria-sort={getAriaSortValue('stars')}>
                <button onClick={() => handleSort('stars')} className="flex items-center justify-end w-full hover:underline focus:outline-2 focus:outline-brand" aria-label="Sort by stars of active repositories">
                  Stars of active repositories{getSortIcon('stars')}
                </button>
              </th>
              <th scope="col" className="px-4 py-3 text-right font-bold" aria-sort={getAriaSortValue('active-repos')}>
                <button onClick={() => handleSort('active-repos')} className="flex items-center justify-end w-full hover:underline focus:outline-2 focus:outline-brand" aria-label="Sort by active repositories — currently on GitHub, not archived, and pushed to within 180 days">
                  Active repositories{getSortIcon('active-repos')}
                </button>
              </th>
              <th scope="col" className="px-4 py-3 text-right font-bold hidden lg:table-cell" aria-sort={getAriaSortValue('all-repos')}>
                <button onClick={() => handleSort('all-repos')} className="flex items-center justify-end w-full hover:underline focus:outline-2 focus:outline-brand" aria-label="Sort by live repositories — currently on GitHub">
                  Live repositories{getSortIcon('all-repos')}
                </button>
              </th>
              {hasUnavailableData && (
                <th scope="col" className="px-4 py-3 text-right font-bold" aria-sort={getAriaSortValue('unavailable-repos')}>
                  <button onClick={() => handleSort('unavailable-repos')} className="flex items-center justify-end w-full hover:underline focus:outline-2 focus:outline-brand" aria-label="Sort by unavailable repositories — previously on GitHub but not currently found">
                    Unavailable repositories{getSortIcon('unavailable-repos')}
                  </button>
                </th>
              )}
              <th scope="col" className="px-4 py-3 text-right font-bold" aria-sort={getAriaSortValue('fte')}>
                <button onClick={() => handleSort('fte')} className="flex items-center justify-end w-full hover:underline focus:outline-2 focus:outline-brand" aria-label="Sort by total FTE">
                  Total FTE{getSortIcon('fte')}
                </button>
              </th>
              <th scope="col" className="px-4 py-3 text-right font-bold hidden lg:table-cell" aria-sort={getAriaSortValue('digitalDataFte')}>
                <button onClick={() => handleSort('digitalDataFte')} className="flex items-center justify-end w-full hover:underline focus:outline-2 focus:outline-brand" aria-label="Sort by digital &amp; data FTE">
                  Digital &amp; data FTE{getSortIcon('digitalDataFte')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {topLevel.length === 0 ? (
              <tr>
                <td colSpan={hasUnavailableData ? 8 : 7} className="px-4 py-8 text-center text-grey">
                  No organisations match your search criteria.
                </td>
              </tr>
            ) : (
              topLevel.map((entry) => renderRows(entry))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
