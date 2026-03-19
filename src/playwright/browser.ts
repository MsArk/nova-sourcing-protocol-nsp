import { chromium, Browser, BrowserContext, Page, LaunchOptions } from 'playwright';
import { logger } from '../utils/logger.js';

export interface BrowserOptions extends LaunchOptions {
  storageStatePath?: string;
}

export class BrowserManager {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;

  async init(options: BrowserOptions = {}) {
    const { storageStatePath, ...launchOptions } = options;

    this.browser = await chromium.launch({
      headless: process.env.HEADLESS !== 'false',
      slowMo: parseInt(process.env.SLOW_MO || '500'),
      ...launchOptions,
    });

    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      storageState: storageStatePath,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    });

    logger.info('Browser initialized successfully');
    return { browser: this.browser, context: this.context };
  }

  async newPage(): Promise<Page> {
    if (!this.context) throw new Error('Browser context not initialized');
    return await this.context.newPage();
  }

  async close() {
    if (this.context) await this.context.close();
    if (this.browser) await this.browser.close();
    logger.info('Browser closed');
  }

  async saveStorageState(path: string) {
    if (!this.context) throw new Error('Browser context not initialized');
    await this.context.storageState({ path });
    logger.info(`Storage state saved to ${path}`);
  }
}

export const browserManager = new BrowserManager();
