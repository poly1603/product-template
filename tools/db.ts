import { existsPath, loadWorkspaceConfig, resolvePath } from './_config';
import { bin, run } from './_proc';

const args = process.argv.slice(2);
const helpFlag = args.includes('--help') || args.includes('-h');

// Get command (first non-flag argument)
const command = args.find(arg => !arg.startsWith('-'));

// Parse arguments
const envIndex = args.indexOf('--env');
const envName = envIndex >= 0 ? args[envIndex + 1] : 'local';
const force = args.includes('--force');

if (helpFlag || !command) {
  console.log(`
Usage: pnpm db <command> [options]

Database management commands (Prisma).

Commands:
  migrate          Run pending migrations (prisma migrate deploy)
  migrate:dev      Create and run migrations in dev (prisma migrate dev)
  migrate:reset    Reset database and run all migrations (requires --force)
  seed             Run database seed script
  studio           Open Prisma Studio (database GUI)
  generate         Regenerate Prisma client
  push             Push schema to database without migrations (dev only)
  pull             Pull schema from existing database

Options:
  --env <name>     Environment to use (default: local)
                   Available: local, docker, staging, prod
  --force          Required for destructive operations (reset)
  --help, -h       Show this help message

Examples:
  pnpm db migrate                    # Run pending migrations
  pnpm db migrate:dev                # Create new migration
  pnpm db migrate:reset --force      # Reset and reseed database
  pnpm db seed                       # Run seed script
  pnpm db studio                     # Open database GUI
  pnpm db generate                   # Regenerate Prisma client
`);
  process.exit(command ? 0 : 1);
}

const cfg: any = loadWorkspaceConfig();
const envCfg = cfg.envs?.[envName] ?? cfg.envs?.local ?? {};
const databaseUrl = envCfg.databaseUrl ?? 'mysql://app:app@localhost:3306/app';

function log(msg: string) {
  process.stdout.write(`[db] ${msg}\n`);
}

async function runPrisma(prismaArgs: string[]): Promise<void> {
  if (!existsPath('apps/api/prisma')) {
    log('No Prisma schema found at apps/api/prisma');
    process.exit(1);
  }

  await run(bin('pnpm'), ['prisma', ...prismaArgs], {
    cwd: resolvePath('apps/api'),
    env: { ...process.env, DATABASE_URL: databaseUrl }
  });
}

async function main() {
  log(`env=${envName}`);

  switch (command) {
    case 'migrate':
      log('Running migrations...');
      await runPrisma(['migrate', 'deploy']);
      log('Migrations complete');
      break;

    case 'migrate:dev':
      log('Running migrate dev (this will create a new migration if schema changed)...');
      await runPrisma(['migrate', 'dev']);
      break;

    case 'migrate:reset':
      if (!force) {
        log('ERROR: migrate:reset requires --force flag');
        log('This will DELETE ALL DATA in the database!');
        process.exit(1);
      }
      log('Resetting database...');
      await runPrisma(['migrate', 'reset', '--force']);
      log('Database reset complete');
      break;

    case 'seed':
      log('Running seed...');
      await runPrisma(['db', 'seed']);
      log('Seed complete');
      break;

    case 'studio':
      log('Opening Prisma Studio...');
      await runPrisma(['studio']);
      break;

    case 'generate':
      log('Generating Prisma client...');
      await runPrisma(['generate']);
      log('Generate complete');
      break;

    case 'push':
      log('Pushing schema to database...');
      await runPrisma(['db', 'push']);
      log('Push complete');
      break;

    case 'pull':
      log('Pulling schema from database...');
      await runPrisma(['db', 'pull']);
      log('Pull complete');
      break;

    default:
      log(`Unknown command: ${command}`);
      log('Run "pnpm db --help" for available commands');
      process.exit(1);
  }
}

main().catch((e: any) => {
  process.stderr.write(`[db] failed: ${e.stack ?? e.message}\n`);
  process.exit(1);
});
