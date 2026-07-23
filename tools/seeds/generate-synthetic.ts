import { createTwoTenantFixtures } from '../../packages/testing/src/fixtures/tenants';

process.stdout.write(`${JSON.stringify({ tenants: createTwoTenantFixtures() }, null, 2)}\n`);
