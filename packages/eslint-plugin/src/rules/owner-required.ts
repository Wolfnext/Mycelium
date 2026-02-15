import { ESLintUtils, TSESTree } from '@typescript-eslint/utils';

const createRule = ESLintUtils.RuleCreator(
  (name) => `https://github.com/mycelium/eslint-plugin-mycelium#${name}`
);

const OWNER_PATTERN = /@owner\s+\S+/;

export const ownerRequired = createRule({
  name: 'owner-required',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require @owner JSDoc tag on exported declarations',
    },
    messages: {
      missingOwner:
        'Exported {{kind}} "{{name}}" is missing an @owner JSDoc tag.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    function checkExport(node: TSESTree.ExportNamedDeclaration) {
      const decl = node.declaration;
      if (!decl) return;

      const sourceCode = context.sourceCode;
      const comments = sourceCode.getCommentsBefore(node);
      const hasOwner = comments.some(
        (c) => c.type === 'Block' && OWNER_PATTERN.test(c.value)
      );

      if (hasOwner) return;

      if (decl.type === 'FunctionDeclaration' && decl.id) {
        context.report({
          node,
          messageId: 'missingOwner',
          data: { kind: 'function', name: decl.id.name },
        });
      } else if (decl.type === 'ClassDeclaration' && decl.id) {
        context.report({
          node,
          messageId: 'missingOwner',
          data: { kind: 'class', name: decl.id.name },
        });
      } else if (decl.type === 'VariableDeclaration') {
        for (const declarator of decl.declarations) {
          if (declarator.id.type === 'Identifier') {
            context.report({
              node,
              messageId: 'missingOwner',
              data: { kind: 'variable', name: declarator.id.name },
            });
          }
        }
      } else if (decl.type === 'TSInterfaceDeclaration') {
        context.report({
          node,
          messageId: 'missingOwner',
          data: { kind: 'type', name: decl.id.name },
        });
      } else if (decl.type === 'TSTypeAliasDeclaration') {
        context.report({
          node,
          messageId: 'missingOwner',
          data: { kind: 'type', name: decl.id.name },
        });
      }
    }

    function checkDefaultExport(node: TSESTree.ExportDefaultDeclaration) {
      const sourceCode = context.sourceCode;
      const comments = sourceCode.getCommentsBefore(node);
      const hasOwner = comments.some(
        (c) => c.type === 'Block' && OWNER_PATTERN.test(c.value)
      );

      if (!hasOwner) {
        const decl = node.declaration;
        let name = 'default';
        if (
          decl.type === 'FunctionDeclaration' &&
          decl.id
        ) {
          name = decl.id.name;
        } else if (
          decl.type === 'ClassDeclaration' &&
          decl.id
        ) {
          name = decl.id.name;
        }

        context.report({
          node,
          messageId: 'missingOwner',
          data: { kind: 'export', name },
        });
      }
    }

    return {
      ExportNamedDeclaration: checkExport,
      ExportDefaultDeclaration: checkDefaultExport,
    };
  },
});
