import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { SourcingRunRequestSchema, UnifiedProfileSchema, RankResultSchema } from './schemas/sourcing.js';
import { browserManager } from './playwright/browser.js';
import { searchInfoJobs } from './playwright/flows/infojobs.flow.js';
import { searchLinkedIn } from './playwright/flows/linkedin.flow.js';
import { Scorer } from './ranking/scorer.js';
import { logger } from './utils/logger.js';
import { saveRunReport } from './utils/artifacts.js';

class NovaRunnerServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'nova-runner',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();

    this.server.onerror = (error) => logger.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await browserManager.close();
      process.exit(0);
    });
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'healthcheck',
          description: 'Check server status and configuration',
          inputSchema: { type: 'object', properties: {} },
        },
        {
          name: 'search_infojobs',
          description: 'Search and extract profiles from InfoJobs',
          inputSchema: {
            type: 'object',
            properties: {
              query: { type: 'string' },
              maxPages: { type: 'number', default: 1 },
            },
            required: ['query'],
          },
        },
        {
          name: 'run_sourcing_plan',
          description: 'Execute a full sourcing plan (Nova GPT compatible)',
          inputSchema: {
            type: 'object',
            properties: {
              // We use a simplified version for the schema to avoid Zod/MCP schema conversion overhead here
              // but will validate with Zod inside the handler
              runId: { type: 'string' },
              roleName: { type: 'string' },
              sources: { type: 'array', items: { type: 'string' } },
              plan: { type: 'object' },
              limits: { type: 'object' },
            },
            required: ['runId', 'roleName', 'sources', 'plan'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      switch (request.params.name) {
        case 'healthcheck':
          return {
            content: [{ type: 'text', text: JSON.stringify({ status: 'ok', version: '1.0.0', runtime: 'bun' }) }],
          };

        case 'search_infojobs': {
          const { query, maxPages } = request.params.arguments as any;
          const { browser, context } = await browserManager.init();
          const page = await browserManager.newPage();
          try {
            const results = await searchInfoJobs(page, query, maxPages);
            return {
              content: [{ type: 'text', text: JSON.stringify(results, null, 2) }],
            };
          } finally {
            await browserManager.close();
          }
        }

        case 'run_sourcing_plan': {
          const args = SourcingRunRequestSchema.parse(request.params.arguments);
          const startTime = Date.now();
          let allProfiles: any[] = [];
          const errors: Record<string, string> = {};

          await browserManager.init({ headless: args.mode === 'headless' });
          const page = await browserManager.newPage();

          try {
            if (args.sources.includes('infojobs')) {
              try {
                const query = args.plan.keywords.es[0] || args.roleName;
                const results = await searchInfoJobs(page, query, args.limits?.maxPages || 1);
                allProfiles = [...allProfiles, ...results];
              } catch (e: any) {
                errors.infojobs = e.message;
              }
            }

            if (args.sources.includes('linkedin')) {
              try {
                const boolean = args.plan.booleans.linkedin.balanced;
                const results = await searchLinkedIn(page, boolean, args.limits?.maxItems || 5);
                allProfiles = [...allProfiles, ...results];
              } catch (e: any) {
                errors.linkedin = e.message;
              }
            }

            const ranking = Scorer.rankProfiles(allProfiles, args.plan);
            const durationMs = Date.now() - startTime;

            const finalResult = {
              items: allProfiles,
              ranking,
              meta: {
                durationMs,
                pagesVisited: args.limits?.maxPages || 1,
                warnings: [],
                errors,
              },
              artifacts: {}
            };

            await saveRunReport(finalResult, args.runId);

            return {
              content: [{ type: 'text', text: JSON.stringify(finalResult, null, 2) }],
            };
          } finally {
            await browserManager.close();
          }
        }

        default:
          throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${request.params.name}`);
      }
    });
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    logger.info('Nova Runner MCP server running on stdio');
  }
}

const server = new NovaRunnerServer();
server.run().catch(logger.error);
