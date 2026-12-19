import { Suspense } from 'react';
import { fetchGithubRepos, fetchAllGovUkOrgs, fetchPlanningDataOrgs, fetchLgaFteData, fetchCsStatsFteData, fetchUnavailableRepos } from '@/lib/data-fetcher';
import { processOrganisationData, getOrgList, getGroupedFormats } from '@/lib/data-processor';
import OrgDirectory from '@/components/OrgDirectory';
import StaticOrgTable from '@/components/StaticOrgTable';
import LocalTime from '@/components/LocalTime';
import Image from 'next/image';
import Link from 'next/link';


export default async function HomePage() {
  const [repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos] = await Promise.all([
    fetchGithubRepos(), fetchAllGovUkOrgs(), fetchPlanningDataOrgs(), fetchLgaFteData(), fetchCsStatsFteData(), fetchUnavailableRepos(),
  ]);

  const organisations = await processOrganisationData(repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos);
  const orgList = getOrgList(organisations);
  const formats = getGroupedFormats(organisations);

  const buildDate = new Date();
  const accountCount = new Set(orgList.flatMap(org => org.githubOrgs.map(name => name.toLowerCase()))).size;
  const totalLiveRepos = orgList.reduce((sum, entry) => sum + entry.totalRepoCount, 0);
  const totalUnavailableRepos = orgList.reduce((sum, entry) => sum + (entry.unavailableRepoCount ?? 0), 0);
  const hasUnavailableData = totalUnavailableRepos > 0;

  return (
    <div>
      <div className="flex items-center justify-between gap-8 mb-7 border-b border-mid-grey pb-7">
        <div>
          <h1 className="font-bold text-4xl md:text-5xl tracking-tight leading-tight">
            Explore UK public sector code
          </h1>
          <p className="text-lg md:text-xl max-w-2xl mt-3">
            Public sector organisations often publish code across multiple GitHub accounts.
            This site maps those accounts to the organisations behind them, so you can explore all their code in one place.
            You can download the mapping to use in your own projects.
          </p>
          <dl className="grid grid-cols-3 sm:flex gap-2 sm:gap-10 mt-5 mb-2">
            {[
              ['Organisations', orgList.length],
              ['GitHub accounts', accountCount],
              ['Live repositories', totalLiveRepos],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="text-xs sm:text-base">{label}</dt>
                <dd className="font-bold text-xl sm:text-3xl">{value.toLocaleString('en-GB')}</dd>
              </div>
            ))}
          </dl>
          <p className="text-grey mb-5">Code statistics updated <LocalTime iso={buildDate.toISOString()} /></p>
          <Link href="/data" className="inline-block bg-brand text-white font-bold text-sm sm:text-base px-3 sm:px-4 py-3 action hover:bg-dark-brand">
            Get the mapping data <span className="font-normal whitespace-nowrap">(CSV or JSON)</span> →
          </Link>
        </div>
        <Image src="/civic.svg" width={360} height={210} alt="" className="hidden lg:block w-[30%] max-w-[360px]" />
      </div>

      <Suspense fallback={<StaticOrgTable entries={orgList} hasUnavailableData={hasUnavailableData} />}>
        <OrgDirectory entries={orgList} availableFormats={formats} hasUnavailableData={hasUnavailableData} />
      </Suspense>
    </div>
  );
}
