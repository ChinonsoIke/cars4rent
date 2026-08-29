const { spawnSync } = require('child_process');
const path = require('path');
const env = require('../src/config/env');
const { prismaSchemaPath, assertDatabaseUrl } = require('../src/config/database');

const args = process.argv.slice(2);
if (!args.length) {
  console.error('Usage: node scripts/prisma-cli.js <prisma args>');
  process.exit(1);
}

assertDatabaseUrl(env.dbProvider);

const prismaCli = require.resolve('prisma/build/index.js');
const result = spawnSync(process.execPath, [prismaCli, ...args, '--schema', prismaSchemaPath(env.dbProvider)], {
  stdio: 'inherit',
  cwd: path.join(__dirname, '..'),
  env: process.env,
});

process.exit(result.status ?? 1);
