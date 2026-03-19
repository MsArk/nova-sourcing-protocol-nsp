import { UnifiedProfile, SourcingPlan, RankResult } from '../schemas/sourcing.js';
import { logger } from '../utils/logger.js';

export class Scorer {
  static rankProfiles(profiles: UnifiedProfile[], plan: SourcingPlan): RankResult {
    const weightsTotal = plan.scorecard.criteria.reduce((sum, c) => sum + c.weight, 0);

    const ranked = profiles.map(profile => {
      let score = 0;
      const breakdown: any = {};
      const risks: string[] = [];
      const questions: string[] = [];
      const needsEvidence: string[] = [...profile.signals.needsEvidence];

      for (const criterion of plan.scorecard.criteria) {
        let criterionScore = 0;
        const matches = this.checkEvidence(profile, criterion.evidence);

        if (matches.length > 0) {
          criterionScore = criterion.weight * (matches.length / criterion.evidence.length);
          score += criterionScore;
          breakdown[criterion.name] = {
            score: criterionScore,
            matches
          };
        } else {
          needsEvidence.push(`Missing evidence for: ${criterion.name}`);
        }
      }

      // Check dealbreakers
      for (const db of plan.dealbreakers) {
        if (this.containsKeyword(profile, db)) {
          score = 0;
          risks.push(`Dealbreaker triggered: ${db}`);
        }
      }

      return {
        score: Math.round((score / weightsTotal) * 100),
        profile,
        breakdown,
        risks,
        questions,
        needsEvidence: [...new Set(needsEvidence)]
      };
    });

    return {
      ranked: ranked.sort((a, b) => b.score - a.score),
      meta: {
        weightsTotal,
        assumptions: ['Keyword matching is literal', 'Score normalized to 0-100']
      }
    };
  }

  private static checkEvidence(profile: UnifiedProfile, evidence: string[]): string[] {
    const found: string[] = [];
    const textToSearch = `${profile.nameOrTitle} ${profile.headline || ''} ${profile.summary || ''} ${profile.skills?.join(' ') || ''}`.toLowerCase();

    for (const ev of evidence) {
      if (textToSearch.includes(ev.toLowerCase())) {
        found.push(ev);
      }
    }
    return found;
  }

  private static containsKeyword(profile: UnifiedProfile, keyword: string): boolean {
    const textToSearch = `${profile.nameOrTitle} ${profile.headline || ''} ${profile.summary || ''} ${profile.skills?.join(' ') || ''}`.toLowerCase();
    return textToSearch.includes(keyword.toLowerCase());
  }
}
