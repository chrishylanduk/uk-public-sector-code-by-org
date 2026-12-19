import { ImageResponse } from 'next/og';
import { readFileSync } from 'fs';
import path from 'path';
import { fetchGithubRepos, fetchAllGovUkOrgs, fetchPlanningDataOrgs, fetchLgaFteData, fetchCsStatsFteData } from '@/lib/data-fetcher';
import { processOrganisationData, getOrgList } from '@/lib/data-processor';

export const dynamic = 'force-static';
export const alt = 'UK Public Sector Code by Organisation. Explore open source repositories and download the mapping of GitHub accounts to public bodies.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OgImage() {
  const [repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData] = await Promise.all([
    fetchGithubRepos(), fetchAllGovUkOrgs(), fetchPlanningDataOrgs(), fetchLgaFteData(), fetchCsStatsFteData(),
  ]);
  const organisations = await processOrganisationData(repos, govOrgs, planningOrgs, lgaFteData, csStatsFteData);
  const orgList = getOrgList(organisations);
  const accountCount = new Set(orgList.flatMap(org => org.githubOrgs.map(name => name.toLowerCase()))).size;
  const liveCount = orgList.reduce((sum, org) => sum + org.totalRepoCount, 0);
  const illustration = readFileSync(path.join(process.cwd(), 'public/civic.svg'), 'base64');

  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: 'white', color: '#29221f' }}>
        <div style={{ display: 'flex', background: '#842600', color: 'white', borderBottom: '8px solid #ff9448', padding: '22px 60px', fontSize: 32, fontWeight: 700 }}>
          publicsectorcodebyorg.co.uk
        </div>
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between', padding: '0 60px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 62, letterSpacing: -2, WebkitTextStroke: '1.5px #29221f', fontWeight: 700, lineHeight: 1.08 }}>
            <span>UK Public Sector</span>
            <span>Code by Organisation</span>
          </div>
          <img src={`data:image/svg+xml;base64,${illustration}`} width={414} height={242} alt="" />
        </div>
        <div style={{ display: 'flex', margin: '0 60px', padding: '32px 0 48px', borderTop: '2px solid #b1b4b6' }}>
          {[
            ['Organisations', orgList.length],
            ['GitHub accounts', accountCount],
            ['Live repositories', liveCount],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', width: '33%', fontSize: 28 }}>
              <span style={{ fontSize: 48, fontWeight: 700, WebkitTextStroke: '1px #29221f' }}>{value.toLocaleString('en-GB')}</span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
