const { spawnSync } = require('child_process');
const path = require('path');

require('../src/config/env');

const prismaCli = require.resolve('prisma/build/index.js');
const backendRoot = path.join(__dirname, '..');

const schemas = [
  {
    label: 'sqlite',
    schema: path.join(backendRoot, 'prisma/schema.prisma'),
    fallbackUrl: 'file:./dev.db',
  },
  {
    label: 'postgresql',
    schema: path.join(backendRoot, 'prisma/postgresql/schema.prisma'),
    fallbackUrl: 'postgresql://localhost:5432/cars4rent',
  },
];

for (const { label, schema, fallbackUrl } of schemas) {
  const result = spawnSync(process.execPath, [prismaCli, 'generate', '--schema', schema], {
    stdio: 'inherit',
    cwd: backendRoot,
    env: {
      ...process.env,
      DATABASE_URL: fallbackUrl,
    },
  });
  if (result.status) {
    console.error(`Failed to generate Prisma client for ${label}`);
    process.exit(result.status);
  }
}
