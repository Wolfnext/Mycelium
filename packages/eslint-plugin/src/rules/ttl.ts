import { ESLintUtils, TSESTree } from '@typescript-eslint/utils';

const createRule = ESLintUtils.RuleCreator(
  (name) => `https://github.com/mycelium/eslint-plugin-mycelium#${name}`
);

const TTL_PATTERN = /@ttl\s+(\d+)/;

export const ttl = createRule({
  name: 'ttl',
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Warn about code with @ttl (time-to-live) tags that may need review based on activity',
    },
    messages: {
      ttlWarning:
        'This code has a TTL of {{days}} days. Ensure it shows activity within that window or remove it.',
      invalidTtl:
        'Invalid @ttl value. Expected a positive number of days.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    function checkNode(
      node:
        | TSESTree.FunctionDeclaration
        | TSESTree.ClassDeclaration
        | TSESTree.VariableDeclaration
        | TSESTree.ExportNamedDeclaration
        | TSESTree.ExportDefaultDeclaration
    ) {
      const sourceCode = context.sourceCode;
      const comments = sourceCode.getCommentsBefore(node);

      for (const comment of comments) {
        if (comment.type !== 'Block') continue;
        const text = comment.value;
        const match = TTL_PATTERN.exec(text);
        if (!match) continue;

        const days = parseInt(match[1], 10);
        if (isNaN(days) || days <= 0) {
          context.report({
            node,
            messageId: 'invalidTtl',
          });
          continue;
        }

        // Static lint can only flag that TTL exists and the team should verify activity.
        // Actual git-based TTL checking is done by the CLI decomposer agent.
        context.report({
          node,
          messageId: 'ttlWarning',
          data: { days: String(days) },
        });
      }
    }

    return {
      FunctionDeclaration: checkNode,
      ClassDeclaration: checkNode,
      VariableDeclaration: checkNode,
      ExportNamedDeclaration: checkNode,
      ExportDefaultDeclaration: checkNode,
    };
  },
});
