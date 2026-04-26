module.exports = {
  apps: [
    {
      name: 'dompet-server',
      cwd: './packages/server',
      script: 'node_modules/.bin/tsx',
      args: 'src/index.ts',
      env: {
        DATABASE_URL: 'file:./dompet.db',
        PORT: '3000',
      },
    },
    {
      name: 'dompet-backup',
      script: './scripts/backup.sh',
      cron_restart: '0 * * * *',
      autorestart: false,
      watch: false,
    },
  ],
};
