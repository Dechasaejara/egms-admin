/** pm2 start ecosystem.config.cjs — used by scripts/deploy-remote.sh */
module.exports = {
  apps: [
    {
      name: "egms-admin",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -H 0.0.0.0",
      env: {
        NODE_ENV: "production",
        PORT: "3001",
        HOSTNAME: "0.0.0.0",
      },
    },
  ],
};
