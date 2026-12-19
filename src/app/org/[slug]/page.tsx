import { fetchGithubRepos, fetchAllGovUkOrgs, fetchPlanningDataOrgs, fetchLgaFteData, fetchCsStatsFteData, fetchUnavailableRepos } from '@/lib/data-fetcher';
import { isActiveRepo } from '@/utils/format';
import { processOrganisationData } from '@/lib/data-processor';
import RepoList from '@/components/RepoList';
import StaticRepoList from '@/components/StaticRepoList';
import LanguageList from '@/components/LanguageList';
import { Suspense } from 'react';
import Link from 'next/link';
import StatLink from '@/components/StatLink';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';


export async function generateStaticParams() {
  const [repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos] = await Promise.all([fetchGithubRepos(), fetchAllGovUkOrgs(), fetchPlanningDataOrgs(), fetchLgaFteData(), fetchCsStatsFteData(), fetchUnavailableRepos()]);
  const organisations = await processOrganisationData(repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos);
  return organisations.map((org) => ({ slug: org.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos] = await Promise.all([fetchGithubRepos(), fetchAllGovUkOrgs(), fetchPlanningDataOrgs(), fetchLgaFteData(), fetchCsStatsFteData(), fetchUnavailableRepos()]);

  const organisations = await processOrganisationData(repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos);
  const org = organisations.find((d) => d.slug === slug);

  if (!org) {
    return {
      title: 'Organisation Not Found',
    };
  }

  return {
    title: `${org.name} - UK Public Sector Code by Organisation`,
    description: `${org.name} has ${org.repoCount} active open source repositories with ${org.totalStars.toLocaleString('en-GB')} total stars on GitHub.`,
    openGraph: {
      title: `${org.name} - UK Public Sector Code by Organisation`,
      description: `${org.repoCount} active repositories · ${org.totalStars.toLocaleString('en-GB')} total stars`,
    },
  };
}

export default async function OrganisationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos] = await Promise.all([fetchGithubRepos(), fetchAllGovUkOrgs(), fetchPlanningDataOrgs(), fetchLgaFteData(), fetchCsStatsFteData(), fetchUnavailableRepos()]);

  const organisations = await processOrganisationData(repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos);
  const org = organisations.find((d) => d.slug === slug);

  if (!org) {
    notFound();
  }

  return (
    <div>
      <nav className="mb-6" aria-label="Breadcrumb">
        <ol className="flex items-center space-x-2 text-sm">
          <li>
            <Link
              href="/"
              className="text-brand underline hover:text-dark-brand focus:outline-2 focus:outline-brand"
            >
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-bold">
            {org.name}
          </li>
        </ol>
      </nav>

      <h1 className="text-3xl md:text-4xl tracking-tight font-bold mb-2">{org.name}</h1>
      <p className="text-grey mb-1">{org.format}</p>
      <p className={`text-sm ${org.fte == null && org.digitalDataFte == null ? 'mb-6' : 'mb-1'}`}>
        <svg className="inline-block w-4 h-4 mr-1 text-brand" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
        <a
          href={org.webUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand underline hover:text-dark-brand focus:outline-2 focus:outline-brand break-all"
        >
          {org.webUrl}
        </a>
      </p>
      {(org.fte != null || org.digitalDataFte != null) && (
        <p className="text-sm mb-6 text-grey">
          {org.fte != null && <span>Total FTE: <span className="font-semibold text-dark-brand">{org.fte.toLocaleString('en-GB')}</span></span>}
          {org.fte != null && org.digitalDataFte != null && <span className="mx-2">·</span>}
          {org.digitalDataFte != null && <span>Digital &amp; data FTE: <span className="font-semibold text-dark-brand">{org.digitalDataFte.toLocaleString('en-GB')}</span></span>}
        </p>
      )}
      {(() => {
        const parent = org.parentSlug ? organisations.find((o) => o.slug === org.parentSlug) : null;
        const subs = organisations.filter((o) => o.parentSlug === org.slug);
        if (!parent && subs.length === 0) return null;
        return (
          <div className="text-sm text-grey mb-6 space-y-1">
            {parent && (
              <p>
                Part of{' '}
                <Link
                  href={`/org/${parent.slug}`}
                  className="text-brand underline hover:text-dark-brand focus:outline-2 focus:outline-brand"
                >
                  {parent.name}
                </Link>
              </p>
            )}
            {subs.length > 0 && (
              <p>
                Sub-organisations:{' '}
                {subs.map((sub, i) => (
                  <span key={sub.slug}>
                    {i > 0 && ', '}
                    <Link
                      href={`/org/${sub.slug}`}
                      className="text-brand underline hover:text-dark-brand focus:outline-2 focus:outline-brand"
                    >
                      {sub.name}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </div>
        );
      })()}

      <div className="bg-light-grey p-6 rounded mb-8">
        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 ${org.unavailableRepos?.length ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
          <div>
            <p className="text-sm text-grey mb-1">Stars of active repositories</p>
            <p className="text-3xl font-bold text-dark-brand">
              {org.totalStars.toLocaleString('en-GB')}
            </p>
          </div>
          <div>
            <p className="text-sm text-grey mb-1">Active repositories</p>
            <p className="text-3xl font-bold text-dark-brand">
              <StatLink filterValue="active" scrollTarget="repositories">{org.repoCount.toLocaleString('en-GB')}</StatLink>
            </p>
          </div>
          <div>
            <p className="text-sm text-grey mb-1">Live repositories</p>
            <p className="text-3xl font-bold text-dark-brand">
              <StatLink filterValue="all" scrollTarget="repositories">{org.totalRepoCount.toLocaleString('en-GB')}</StatLink>
            </p>
          </div>
          {org.unavailableRepos?.length ? (
            <div>
              <p className="text-sm text-grey mb-1">Unavailable repositories</p>
              <p className="text-3xl font-bold text-dark-brand">
                <StatLink filterValue="unavailable" scrollTarget="repositories">{org.unavailableRepos.length.toLocaleString('en-GB')}</StatLink>
              </p>
            </div>
          ) : null}
          <div>
            <p className="text-sm text-grey mb-1">Languages of active repositories</p>
            {(() => {
              const activeRepos = org.repos.filter(isActiveRepo);
              const langCounts = new Map<string, number>();
              for (const repo of activeRepos) {
                const lang = repo.language ?? 'Unknown';
                langCounts.set(lang, (langCounts.get(lang) ?? 0) + 1);
              }
              const languages = [...langCounts.entries()]
                .sort((a, b) => a[0] === 'Unknown' ? 1 : b[0] === 'Unknown' ? -1 : b[1] - a[1])
                .map(([name, count]) => ({ name, pct: Math.round(count / activeRepos.length * 100) }));
              const staticList = (
                <ol className="mt-1 space-y-0.5">
                  {languages.slice(0, 3).map(({ name, pct }, i) => (
                    <li key={name} className="text-sm">
                      <span className="text-grey mr-1">{i + 1}.</span>
                      <span className="font-semibold">{name}</span>
                      <span className="text-grey"> ({pct}%)</span>
                    </li>
                  ))}
                </ol>
              );
              return (
                <Suspense fallback={staticList}>
                  <LanguageList languages={languages} />
                </Suspense>
              );
            })()}
          </div>
        </div>
        <p className="text-xs text-grey mb-2">
          <strong>Active:</strong> currently on GitHub, not archived, and pushed to within 180 days. <strong>Live:</strong> currently on GitHub.
          {org.unavailableRepos?.length ? <> <strong>Unavailable:</strong> previously on GitHub but not currently found.</> : null}
        </p>
        <div className="border-t border-mid-grey pt-4">
          <p className="text-sm text-grey mb-1">GitHub accounts</p>
          <p className="text-base font-semibold [overflow-wrap:anywhere]">
            {[...org.githubOrgs].sort((a, b) => {
              const aCount = org.repos.filter((r) => r.owner === a && isActiveRepo(r)).length;
              const bCount = org.repos.filter((r) => r.owner === b && isActiveRepo(r)).length;
              return bCount - aCount;
            }).map((githubOrg, index) => {
              const isInactive = !org.repos.some(
                (repo) => repo.owner === githubOrg && isActiveRepo(repo)
              );
              return (
                <span key={githubOrg}>
                  {index > 0 && ', '}
                  <span>
                    <a
                      href={`https://github.com/${githubOrg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand underline hover:text-dark-brand focus:outline-2 focus:outline-brand"
                    >
                      {githubOrg}
                    </a>
                    {isInactive && <span className="text-sm font-normal text-grey"> (inactive)</span>}
                  </span>
                </span>
              );
            })}
          </p>
        </div>
      </div>

      <h3 id="repositories" className="text-2xl font-bold mb-4">Repositories</h3>
      <Suspense fallback={<StaticRepoList repos={org.repos} />}>
        <RepoList repos={org.repos} unavailableRepos={org.unavailableRepos} />
      </Suspense>
    </div>
  );
}
