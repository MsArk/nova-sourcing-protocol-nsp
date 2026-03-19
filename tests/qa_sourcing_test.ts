import { browserManager } from "../src/playwright/browser.js";
import { searchCandidatesInfoJobs } from "../src/playwright/flows/infojobs.flow.js";
import { logger } from "../src/utils/logger.js";
import * as dotenv from "dotenv";

dotenv.config();

async function runQASourcingTest() {
  // Boolean String Nivel 2 (Equilibrado) de Nova
  const query = '("QA Automation" OR "Test Engineer") AND (Playwright OR Selenium) AND ("Azure DevOps" OR CI/CD) AND (Postman OR "API testing") AND (fintech OR lending OR banking OR mortgage) AND Madrid';

  logger.info(`Starting REAL candidate search test for: "${query}"`);

  try {
    // Usar HEADLESS=false si quieres ver el proceso o si sospechas de CAPTCHAs
    await browserManager.init({ headless: process.env.HEADLESS !== 'false' });
    const page = await browserManager.newPage();

    logger.info("Navegando a InfoJobs Empresas e iniciando búsqueda de CVs...");
    const results = await searchCandidatesInfoJobs(page, query, 1);

    logger.info(`Prueba completada. Encontrados ${results.length} candidatos.`);

    if (results.length > 0) {
      console.log("\n--- Ejemplo de Candidato Encontrado ---");
      console.log(JSON.stringify(results[0], null, 2));
      console.log("---------------------------------------\n");
    } else {
      logger.warn("No se encontraron candidatos. Revisa los logs o activa modo interactivo.");
      const path = "debug_candidate_search.png";
      await page.screenshot({ path });
      logger.info(`Screenshot de depuración guardado en: ${path}`);
    }

  } catch (error) {
    logger.error("Error durante la prueba de sourcing:", error);
  } finally {
    await browserManager.close();
    process.exit(0);
  }
}

runQASourcingTest();
