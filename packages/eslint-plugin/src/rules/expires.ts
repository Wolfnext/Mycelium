import { ESLintUtils, TSESTree } from '@typescript-eslint/utils';

const createRule = ESLintUtils.RuleCreator(
  (name) => `https://github.com/mycelium/eslint-plugin-mycelium#${name}`
);

const EXPIRES_PATTERN = /@expires\s+(\d{4}-\d{2}-\d{2})(?:\s+(.*))?/;

export const expires = createRule({
  name: 'expires',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce expiration dates on code blocks via @expires JSDoc tag',
    },
    messages: {
      expired:
        'Code expired on {{date}}.{{reason}} This code should be removed or renewed.',
      invalidDate:
        'Invalid date format in @expires tag. Expected YYYY-MM-DD, got "{{date}}".',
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
        const match = EXPIRES_PATTERN.exec(text);
        if (!match) continue;

        const dateStr = match[1];
        const reason = match[2]?.trim();

        const parsed = parseDate(dateStr);
        if (!parsed) {
          context.report({
            node,
            messageId: 'invalidDate',
            data: { date: dateStr },
          });
          continue;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (parsed < today) {
          context.report({
            node,
            messageId: 'expired',
            data: {
              date: dateStr,
              reason: reason ? ` Reason: ${reason}.` : '',
            },
          });
        }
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

function parseDate(str: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (isNaN(d.getTime())) return null;
  return d;
}
