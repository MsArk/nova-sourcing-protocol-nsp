import { Page } from 'playwright';
import { INFOJOBS_SELECTORS } from '../selectors/infojobs.selectors.js';
import { UnifiedProfile } from '../../schemas/sourcing.js';
import { randomDelay } from '../rateLimit.js';
import { logger } from '../../utils/logger.js';

/**
 * Handles login for InfoJobs Empresas
 */
export async function loginInfoJobsEmpresas(page: Page): Promise<boolean> {
  const user = process.env.INFOJOBS_USER;
  const pass = process.env.INFOJOBS_PASS;

  if (!user || !pass) {
    logger.error('InfoJobs credentials (INFOJOBS_USER, INFOJOBS_PASS) are missing in .env');
    return false;
  }

  logger.info('Starting InfoJobs Empresas login...');
  await page.goto(INFOJOBS_SELECTORS.EMPLOYER_LOGIN.URL, { waitUntil: 'networkidle' });

  // Check if already logged in (landing directly on dashboard)
  if (page.url().includes('dashboard') || page.url().includes('cv-search')) {
    logger.info('Already logged in to InfoJobs Empresas.');
    return true;
  }

  try {
    await page.fill(INFOJOBS_SELECTORS.EMPLOYER_LOGIN.EMAIL_INPUT, user);
    await page.fill(INFOJOBS_SELECTORS.EMPLOYER_LOGIN.PASSWORD_INPUT, pass);
    await page.click(INFOJOBS_SELECTORS.EMPLOYER_LOGIN.SUBMIT_BUTTON);

    await page.waitForNavigation({ waitUntil: 'networkidle' });

    if (page.url().includes('login') || page.url().includes('error')) {
      logger.error('InfoJobs login failed. Please check credentials or handle CAPTCHA manually in interactive mode.');
      return false;
    }

    logger.info('InfoJobs Empresas login successful.');
    return true;
  } catch (error) {
    logger.error('Error during InfoJobs login:', error);
    return false;
  }
}

/**
 * Search for candidates (CVs) in InfoJobs
 */
export async function searchCandidatesInfoJobs(page: Page, query: string, maxPages: number): Promise<UnifiedProfile[]> {
  const profiles: UnifiedProfile[] = [];

  // Login first
  const loggedIn = await loginInfoJobsEmpresas(page);
  if (!loggedIn) return [];

  logger.info(`Searching InfoJobs Candidates for: ${query}`);
  await page.goto(INFOJOBS_SELECTORS.CANDIDATE_SEARCH.URL, { waitUntil: 'networkidle' });

  try {
    await page.fill(INFOJOBS_SELECTORS.CANDIDATE_SEARCH.KEYWORD_INPUT, query);
    await page.click(INFOJOBS_SELECTORS.CANDIDATE_SEARCH.SEARCH_BUTTON);
    await page.waitForLoadState('networkidle');
  } catch (e) {
    logger.error('Error initiating candidate search:', e);
    return [];
  }

  let currentPage = 1;
  while (currentPage <= maxPages) {
    logger.info(`Processing candidate search results page ${currentPage}`);

    // Extract links from results
    const candidateLinks = await page.$$eval(INFOJOBS_SELECTORS.CANDIDATE_SEARCH.RESULT_LINK, nodes =>
      nodes.map(n => (n as HTMLAnchorElement).href)
    );

    for (const link of candidateLinks) {
      if (profiles.length >= 20) break; // Demo limit
      try {
        const profile = await extractCandidateProfile(page, link);
        if (profile) profiles.push(profile);
      } catch (e) {
        logger.error(`Error extracting candidate from ${link}: ${e}`);
      }
    }

    if (currentPage < maxPages) {
      const nextButton = await page.$(INFOJOBS_SELECTORS.CANDIDATE_SEARCH.PAGINATION_NEXT);
      if (nextButton && await nextButton.isEnabled()) {
        await nextButton.click();
        await page.waitForLoadState('networkidle');
        await randomDelay();
        currentPage++;
      } else {
        break;
      }
    } else {
      break;
    }
  }

  return profiles;
}

/**
 * Extract data from a candidate CV page
 */
async function extractCandidateProfile(page: Page, url: string): Promise<UnifiedProfile | null> {
  await page.goto(url, { waitUntil: 'networkidle' });
  await randomDelay(1000, 2000);

  // Reveal contact data
  try {
    const showButton = await page.$(INFOJOBS_SELECTORS.CANDIDATE_PROFILE.SHOW_CONTACT_BUTTON);
    if (showButton) await showButton.click();
    await randomDelay(500, 1000);
  } catch (e) {
    logger.warn('Could not click show contact button, data might be hidden.');
  }

  const data = await page.evaluate((selectors) => {
    const name = document.querySelector(selectors.CANDIDATE_PROFILE.NAME)?.textContent?.trim() || 'Candidato Oculto';
    const email = document.querySelector(selectors.CANDIDATE_PROFILE.EMAIL)?.textContent?.trim() || '';
    const phone = document.querySelector(selectors.CANDIDATE_PROFILE.PHONE)?.textContent?.trim() || '';

    // Extract experience text
    const experienceText = document.querySelector(selectors.CANDIDATE_PROFILE.EXPERIENCE_SECTION)?.textContent?.trim() || '';

    return { name, email, phone, experience: experienceText };
  }, INFOJOBS_SELECTORS);

  return {
    source: 'infojobs',
    url,
    nameOrTitle: data.name,
    headline: data.name, // Placeholder
    summary: data.experience,
    location: '', // Refined later
    skills: [], // Extracted from experience
    signals: {
      strong: [],
      weak: [],
      needsEvidence: []
    },
    raw: {
      extractedAt: new Date().toISOString(),
      contact: { email: data.email, phone: data.phone }
    }
  };
}

// Legacy support (refactored to point to candidate search if query is likely a role)
export async function searchInfoJobs(page: Page, query: string, maxPages: number): Promise<UnifiedProfile[]> {
  return searchCandidatesInfoJobs(page, query, maxPages);
}
