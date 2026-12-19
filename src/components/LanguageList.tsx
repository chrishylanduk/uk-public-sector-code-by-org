'use client';

import { useQueryState, parseAsBoolean } from 'nuqs';

interface Props {
  languages: { name: string; pct: number }[];
}

export default function LanguageList({ languages }: Props) {
  const [showAll, setShowAll] = useQueryState('show-langs', parseAsBoolean.withDefault(false).withOptions({ history: 'replace', shallow: true, scroll: false }));
  const visible = showAll ? languages : languages.slice(0, 3);

  if (languages.length === 0) return <p className="text-base text-grey mt-1">None recorded</p>;

  return (
    <div>
      <ol className="mt-1 space-y-0.5">
        {visible.map(({ name, pct }, i) => (
          <li key={name} className="text-base">
            <span className="text-grey mr-1">{i + 1}.</span>
            <span className="font-semibold">{name}</span>
            <span className="text-grey"> ({pct}%)</span>
          </li>
        ))}
      </ol>
      {languages.length > 3 && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="mt-2 text-base text-brand underline hover:text-brand focus:outline-2 focus:outline-brand"
        >
          {showAll ? 'Show less' : `Show all ${languages.length}`}
        </button>
      )}
    </div>
  );
}
