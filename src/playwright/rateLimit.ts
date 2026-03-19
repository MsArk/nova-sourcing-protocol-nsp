import { logger } from '../utils/logger.js';

export async function randomDelay(min: number = 1000, max: number = 3000) {
  const delay = Math.floor(Math.random() * (max - min + 1) + min);
  logger.debug(`Waiting for ${delay}ms...`);
  return new Promise(resolve => setTimeout(resolve, delay));
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  retries: number = 3,
  delayMs: number = 2000
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (retries === 0) throw error;
    logger.warn(`Task failed, retrying in ${delayMs}ms... (${retries} left)`);
    await new Promise(resolve => setTimeout(resolve, delayMs));
    return withRetry(fn, retries - 1, delayMs * 2);
  }
}
