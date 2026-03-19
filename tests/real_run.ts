import { browserManager } from "../src/playwright/browser.js";
import { searchInfoJobs } from "../src/playwright/flows/infojobs.flow.js";
import { logger } from "../src/utils/logger.js";

async function runRealTest() {
  const query = "Frontend React Developer";
  logger.info(`Starting real search test for: "${query}"`);

  try {
    // Inicializar navegador en modo headless para el entorno de ejecución
    await browserManager.init({ headless: true });
    const page = await browserManager.newPage();

    logger.info("Navegando a InfoJobs...");
    const results = await searchInfoJobs(page, query, 1);

    logger.info(`Prueba completada. Encontrados ${results.length} perfiles.`);

    if (results.length > 0) {
      console.log("\n--- Ejemplo de Resultado ---");
      console.log(JSON.stringify(results[0], null, 2));
      console.log("----------------------------\n");
    } else {
      logger.warn("No se encontraron resultados en esta ejecución.");
      const path = "debug_screenshot.png";
      await page.screenshot({ path });
      logger.info(`Screenshot de depuración guardado en: ${path}`);
    }

  } catch (error) {
    logger.error("Error durante la prueba real:", error);
  } finally {
    await browserManager.close();
    process.exit(0);
  }
}

runRealTest();
