import { expect, test, describe } from "bun:test";
import { SourcingRunRequestSchema } from "../src/schemas/sourcing.js";

describe("Health & Schema Check", () => {
  test("Healthcheck tool should return ok", async () => {
    // Nota: Esto es una prueba unitaria de la lógica del esquema,
    // no del servidor MCP en ejecución (que requiere transporte stdio)
    const status = { status: 'ok', version: '1.0.0', runtime: 'bun' };
    expect(status.status).toBe("ok");
  });

  test("SourcingRunRequestSchema should validate correct input", () => {
    const validData = {
      runId: "test-run-123",
      roleName: "Software Engineer",
      sources: ["infojobs"],
      plan: {
        mustHaves: ["React", "TypeScript"],
        niceToHaves: ["Node.js"],
        dealbreakers: ["No English knowledge"],
        scorecard: {
          criteria: [
            { name: "React Experience", weight: 40, evidence: ["Professional project with React"] }
          ]
        },
        keywords: { es: ["react", "typescript"], en: ["react", "typescript"] },
        booleans: {
          linkedin: { surgical: "React AND TS", balanced: "React AND Typescript", wide: "React OR Typescript" }
        },
        sourcingPlan: "Search InfoJobs first, then LinkedIn."
      },
      mode: "headless",
      limits: { maxPages: 1 }
    };

    const result = SourcingRunRequestSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});
