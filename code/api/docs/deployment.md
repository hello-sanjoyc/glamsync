# Deployment

This project does not use Docker. Deploy the three processes (API, worker, scheduler) as standalone Node.js processes against a managed PostgreSQL and managed Redis instance, using PM2 or a process manager of your choice.

## Prerequisites

- Node.js 22+ LTS
- PostgreSQL (managed, e.g. Supabase/RDS, or self-hosted)
- Redis (managed, e.g. Upstash/ElastiCache, or self-hosted)
- pnpm 12+

## Build and run

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm db:migrate

pnpm start            # API
pnpm start:worker     # Worker
pnpm start:scheduler  # Scheduler
```

## PM2

`ecosystem.config.cjs` defines three apps: `GlamSync-API`, `GlamSync-Worker`, `GlamSync-Scheduler`, each with its own entry point and restart policy. See that file for details. Typical usage:

```bash
pm2 start ecosystem.config.cjs
pm2 logs
pm2 reload ecosystem.config.cjs   # zero-downtime reload of the API; worker/scheduler restart
```

## Database migrations

Never run destructive schema synchronization (e.g. `drizzle-kit push`) against production. Always generate a migration (`pnpm db:generate`) and review the SQL before running `pnpm db:migrate` in a deployment step that runs once, before new application code starts serving traffic.

## Graceful shutdown

All three processes install `SIGTERM`/`SIGINT` handlers that close the Fastify server / BullMQ workers/schedulers, drain the PostgreSQL pool and close the Redis connection before exiting. Configure your process manager / orchestrator's shutdown grace period to allow this to complete (recommended: at least 10 seconds).

## Secrets

Provision environment variables (see `.env.example`) via your platform's secret manager. Never commit `.env` files containing real credentials.

## Backups

PostgreSQL backups and point-in-time recovery should be configured at the managed database provider level. Redis is used only as a cache/queue broker; no durable application state should depend solely on Redis persistence (BullMQ jobs that must survive a Redis restart should be re-derivable from the transactional outbox).
