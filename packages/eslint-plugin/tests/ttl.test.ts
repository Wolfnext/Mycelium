import { describe, it } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { ttl } from '../src/rules/ttl.js';
import * as vitest from 'vitest';

RuleTester.afterAll = vitest.afterAll;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.describe = vitest.describe;

const ruleTester = new RuleTester();

describe('ttl rule', () => {
  ruleTester.run('ttl', ttl, {
    valid: [
      // No @ttl tag
      `function hello() {}`,
    ],
    invalid: [
      {
        code: `/** @ttl 30 */ function stale() {}`,
        errors: [{ messageId: 'ttlWarning' }],
      },
    ],
  });
});
