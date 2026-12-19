import type { GithubRepo } from '@/lib/types';
import { formatDate } from '@/utils/format';

interface Props {
  repo: GithubRepo;
}

export default function RepoCard({ repo }: Props) {
  return (
    <article className="border-t border-mid-grey py-5 hover:bg-light-grey">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-2">
        <h3 className="text-xl font-bold wrap-anywhere">
          <a href={repo.url} target="_blank" rel="noopener noreferrer" className="text-brand underline hover:text-dark-brand">
            {repo.name}
          </a>
          {repo.archived && <span className="text-base font-normal"> (archived)</span>}
        </h3>
        <span>{repo.stargazersCount.toLocaleString('en-GB')} {repo.stargazersCount === 1 ? 'star' : 'stars'}</span>
      </div>
      {repo.description && <p className="mb-2 md:text-lg wrap-anywhere">{repo.description}</p>}
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-grey wrap-anywhere">
        <a href={`https://github.com/${repo.owner}`} target="_blank" rel="noopener noreferrer" className="text-brand underline hover:text-dark-brand">
          github.com/{repo.owner}
        </a>
        {repo.language && <span>Language: {repo.language}</span>}
        {repo.license && <span>Licence: {repo.license.name}</span>}
        <span>Last pushed: {formatDate(new Date(repo.pushedAt))}</span>
      </div>
    </article>
  );
}
