import { z } from 'zod';

export const ScorecardCriteriaSchema = z.object({
  name: z.string(),
  weight: z.number(),
  evidence: z.array(z.string()),
});

export const ScorecardSchema = z.object({
  criteria: z.array(ScorecardCriteriaSchema),
});

export const KeywordsSchema = z.object({
  es: z.array(z.string()),
  en: z.array(z.string()),
  synonyms: z.array(z.string()).optional(),
});

export const BooleanGroupSchema = z.object({
  surgical: z.string(),
  balanced: z.string(),
  wide: z.string(),
});

export const BooleansSchema = z.object({
  linkedin: BooleanGroupSchema,
  xray: BooleanGroupSchema.optional(),
  github: BooleanGroupSchema.optional(),
});

export const SourcingPlanSchema = z.object({
  mustHaves: z.array(z.string()),
  niceToHaves: z.array(z.string()),
  dealbreakers: z.array(z.string()),
  scorecard: ScorecardSchema,
  keywords: KeywordsSchema,
  booleans: BooleansSchema,
  sourcingPlan: z.union([z.string(), z.array(z.string())]),
});

export const SourcingRunRequestSchema = z.object({
  runId: z.string(),
  roleName: z.string(),
  sources: z.array(z.enum(['infojobs', 'linkedin'])),
  plan: SourcingPlanSchema,
  limits: z.object({
    maxPages: z.number().optional().default(3),
    maxItems: z.number().optional().default(10),
    maxTimeMs: z.number().optional(),
  }).optional(),
  mode: z.enum(['interactive', 'headless']).optional().default('headless'),
  debug: z.object({
    screenshots: z.boolean().optional().default(false),
    traces: z.boolean().optional().default(false),
    saveHtmlSnippets: z.boolean().optional().default(false),
  }).optional(),
  output: z.object({
    includeRaw: z.boolean().optional().default(false),
    includeHtmlSnippet: z.boolean().optional().default(false),
    includeScoringBreakdown: z.boolean().optional().default(true),
  }).optional(),
});

export const UnifiedProfileSchema = z.object({
  source: z.enum(['infojobs', 'linkedin']),
  url: z.string().url(),
  nameOrTitle: z.string(),
  location: z.string().optional(),
  headline: z.string().optional(),
  summary: z.string().optional(),
  skills: z.array(z.string()).optional(),
  experienceYears: z.number().nullable().optional(),
  signals: z.object({
    strong: z.array(z.string()),
    weak: z.array(z.string()),
    needsEvidence: z.array(z.string()),
  }),
  raw: z.object({
    extractedAt: z.string(),
    selectorsUsed: z.array(z.string()).optional(),
    htmlSnippet: z.string().optional(),
  }).optional(),
});

export const RankResultSchema = z.object({
  ranked: z.array(z.object({
    score: z.number(),
    profile: UnifiedProfileSchema,
    breakdown: z.any().optional(),
    risks: z.array(z.string()),
    questions: z.array(z.string()),
    needsEvidence: z.array(z.string()),
  })),
  meta: z.object({
    weightsTotal: z.number(),
    assumptions: z.array(z.string()),
  }),
});

export const SourcingRunResultSchema = z.object({
  items: z.array(UnifiedProfileSchema),
  ranking: RankResultSchema.optional(),
  meta: z.object({
    durationMs: z.number(),
    pagesVisited: z.number(),
    warnings: z.array(z.string()),
    errors: z.record(z.string(), z.string()),
  }),
  artifacts: z.object({
    screenshots: z.array(z.string()).optional(),
    traces: z.array(z.string()).optional(),
    report: z.string().optional(),
  }),
});

export type SourcingRunRequest = z.infer<typeof SourcingRunRequestSchema>;
export type SourcingRunResult = z.infer<typeof SourcingRunResultSchema>;
export type UnifiedProfile = z.infer<typeof UnifiedProfileSchema>;
export type RankResult = z.infer<typeof RankResultSchema>;
export type SourcingPlan = z.infer<typeof SourcingPlanSchema>;
