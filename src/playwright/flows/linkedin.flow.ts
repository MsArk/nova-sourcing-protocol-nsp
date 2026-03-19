import { Page } from 'playwright';
import { LINKEDIN_SELECTORS } from '../selectors/linkedin.selectors.js';
import { UnifiedProfile } from '../../schemas/sourcing.js';
import { randomDelay } from '../rateLimit.js';
import { logger } from '../../utils/logger.js';

export async function searchLinkedIn(page: Page, booleanQuery: string, maxItems: number): Promise<UnifiedProfile[]> {
  const profiles: UnifiedProfile[] = [];
  const searchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(booleanQuery)}`;

  logger.info(`Navigating to LinkedIn search: ${booleanQuery}`);
  await page.goto(searchUrl, { waitUntil: 'networkidle' });

  // If redirected to login, wait for user intervention (interactive mode)
  if (page.url().includes('login')) {
    logger.warn('LinkedIn Login required. Please login manually in the browser window.');
    // In a real MCP, the user would see the headful browser or we would timeout
    // For this implementation, we assume interactive mode handles this
    await page.waitForURL('**/search/results/people/**', { timeout: 60000 });
  }

  await randomDelay(3000, 5000);

  const results = await page.$$(LINKEDIN_SELECTORS.RESULT_ITEM);
  logger.info(`Found ${results.length} results on current LinkedIn page`);

  for (const result of results) {
    if (profiles.length >= maxItems) break;

    const data = await result.evaluate((node, selectors) => {
      const name = node.querySelector(selectors.RESULT_TITLE)?.textContent?.trim() || 'LinkedIn User';
      const headline = node.querySelector(selectors.RESULT_HEADLINE)?.textContent?.trim() || '';
      const location = node.querySelector(selectors.RESULT_LOCATION)?.textContent?.trim() || '';
      const url = (node.querySelector(selectors.PROFILE_LINK) as HTMLAnchorElement)?.href || '';

      return { name, headline, location, url };
    }, LINKEDIN_SELECTORS);

    if (data.url && !data.url.includes('/company/')) {
      profiles.push({
        source: 'linkedin',
        url: data.url,
        nameOrTitle: data.name,
        headline: data.headline,
        location: data.location,
        signals: {
          strong: [],
          weak: [],
          needsEvidence: ['Extract skills', 'Extract experience']
        },
        raw: {
          extractedAt: new Date().toISOString()
        }
      });
    }
  }

  return profiles;
}
