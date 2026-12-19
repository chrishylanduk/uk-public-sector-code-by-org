import { Suspense } from 'react';
import { fetchGithubRepos, fetchAllGovUkOrgs, fetchPlanningDataOrgs, fetchLgaFteData, fetchCsStatsFteData, fetchUnavailableRepos } from '@/lib/data-fetcher';
import { processOrganisationData, getOrgList, getGroupedFormats } from '@/lib/data-processor';
import OrgDirectory from '@/components/OrgDirectory';
import StaticOrgTable from '@/components/StaticOrgTable';
import LocalTime from '@/components/LocalTime';
import Link from 'next/link';
import Image from 'next/image';


export default async function HomePage() {
  const [repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos] = await Promise.all([
    fetchGithubRepos(), fetchAllGovUkOrgs(), fetchPlanningDataOrgs(), fetchLgaFteData(), fetchCsStatsFteData(), fetchUnavailableRepos(),
  ]);

  const organisations = await processOrganisationData(repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData, unavailableRepos);
  const orgList = getOrgList(organisations);
  const formats = getGroupedFormats(organisations);

  const buildDate = new Date();
  const accountCount = new Set(orgList.flatMap(org => org.githubOrgs.map(name => name.toLowerCase()))).size;
  const nhs = orgList.find(org => org.slug === 'nhs-england');
  const totalLiveRepos = orgList.reduce((sum, entry) => sum + entry.totalRepoCount, 0);
  const totalUnavailableRepos = orgList.reduce((sum, entry) => sum + (entry.unavailableRepoCount ?? 0), 0);
  const hasUnavailableData = totalUnavailableRepos > 0;

  return (
    <div>
      <div className="intro mb-8 flex items-center justify-between gap-6">
        <div>
          <h1 className="font-bold text-4xl md:text-5xl tracking-tight leading-tight">
            UK public sector code, mapped
          </h1>
          <p className="text-lg md:text-xl max-w-2xl mt-3">
            {nhs && nhs.githubOrgs.length > 1 && (
              <>Our data links NHS England to <Link href={`/org/${nhs.slug}`} className="text-brand underline font-bold">{nhs.githubOrgs.length} GitHub accounts</Link>. </>
            )}
            We match GitHub accounts to the public bodies behind them so you can explore their code in one place or reuse the mapping in your own analysis.
          </p>
          <dl className="grid grid-cols-3 sm:flex gap-2 sm:gap-10 my-5">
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
          <Link href="/data" className="inline-block bg-brand text-white font-bold text-sm sm:text-base px-3 sm:px-4 py-3 mb-4 shadow-[0_3px_0_#682000] hover:bg-dark-brand">
            Get the mapping data <span className="font-normal whitespace-nowrap">(CSV or JSON)</span> →
          </Link>
          <p className="text-sm text-grey">Updated <LocalTime iso={buildDate.toISOString()} /></p>
        </div>
        <Image src="/civic.svg" width={360} height={210} alt="" className="hidden lg:block w-[30%]" />
      </div>

      <Suspense fallback={<StaticOrgTable entries={orgList} hasUnavailableData={hasUnavailableData} />}>
        <OrgDirectory entries={orgList} availableFormats={formats} hasUnavailableData={hasUnavailableData} />
      </Suspense>
    </div>
  );
}
