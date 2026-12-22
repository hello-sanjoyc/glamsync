module.exports = {
  apps: [
    {
      name: 'GlamSync-API',
      script: './dist/server.js',
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      kill_timeout: 15000,
      max_memory_restart: '512M',
    },
    {
      name: 'GlamSync-Worker',
      script: './dist/worker.js',
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      kill_timeout: 15000,
      max_memory_restart: '512M',
    },
    {
      name: 'GlamSync-Scheduler',
      script: './dist/scheduler.js',
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      kill_timeout: 15000,
      max_memory_restart: '256M',
    },
  ],
};
