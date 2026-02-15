import { describe, it } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { ownerRequired } from '../src/rules/owner-required.js';
import * as vitest from 'vitest';

RuleTester.afterAll = vitest.afterAll;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.describe = vitest.describe;

const ruleTester = new RuleTester();

describe('owner-required rule', () => {
  ruleTester.run('owner-required', ownerRequired, {
    valid: [
      // Has @owner tag
      `/** @owner team-frontend */ export function hello() {}`,
      // Non-exported function doesn't need @owner
      `function internal() {}`,
    ],
    invalid: [
      {
        code: `export function hello() {}`,
        errors: [{ messageId: 'missingOwner' }],
      },
      {
        code: `export class Widget {}`,
        errors: [{ messageId: 'missingOwner' }],
      },
      {
        code: `export const value = 42;`,
        errors: [{ messageId: 'missingOwner' }],
      },
    ],
  });
});
