module.exports = {
  apps: [
    {
      name: 'dompet-server',
      cwd: './packages/server',
      script: 'node_modules/.bin/tsx',
      args: 'watch src/index.ts',
      env: {
        DATABASE_URL: 'file:./dompet.db',
        PORT: '3000',
      },
    },
    {
      name: 'dompet-web',
      cwd: './packages/web',
      script: 'node_modules/.bin/vite',
      args: '--host',
    },
  ],
};
