import fs from 'fs/promises';
import path from 'path';
import { Page } from 'playwright';
import { logger } from './logger.js';

export const ARTIFACTS_DIR = 'artifacts';

export async function ensureArtifactsDir() {
  await fs.mkdir(ARTIFACTS_DIR, { recursive: true });
}

export async function saveScreenshot(page: Page, name: string): Promise<string> {
  await ensureArtifactsDir();
  const filename = `${Date.now()}_${name}.png`;
  const filePath = path.join(ARTIFACTS_DIR, filename);
  await page.screenshot({ path: filePath, fullPage: true });
  logger.info(`Screenshot saved: ${filePath}`);
  return filePath;
}

export async function saveHtmlSnippet(html: string, name: string): Promise<string> {
  await ensureArtifactsDir();
  const filename = `${Date.now()}_${name}.html`;
  const filePath = path.join(ARTIFACTS_DIR, filename);
  await fs.writeFile(filePath, html);
  logger.info(`HTML snippet saved: ${filePath}`);
  return filePath;
}

export async function saveRunReport(data: any, runId: string): Promise<string> {
  await ensureArtifactsDir();
  const filename = `report_${runId}.json`;
  const filePath = path.join(ARTIFACTS_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  logger.info(`Run report saved: ${filePath}`);
  return filePath;
}
