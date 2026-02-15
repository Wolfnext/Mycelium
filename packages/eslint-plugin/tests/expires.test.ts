import { describe, it } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { expires } from '../src/rules/expires.js';
import * as vitest from 'vitest';

RuleTester.afterAll = vitest.afterAll;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.describe = vitest.describe;

const ruleTester = new RuleTester();

describe('expires rule', () => {
  ruleTester.run('expires', expires, {
    valid: [
      // No @expires tag
      `function hello() {}`,
      // Future date
      `/** @expires 2099-12-31 */ function hello() {}`,
    ],
    invalid: [
      {
        // Past date
        code: `/** @expires 2020-01-01 */ function hello() {}`,
        errors: [{ messageId: 'expired' }],
      },
      {
        // Past date with reason
        code: `/** @expires 2020-06-15 Remove after migration */ function migrate() {}`,
        errors: [{ messageId: 'expired' }],
      },
    ],
  });
});
