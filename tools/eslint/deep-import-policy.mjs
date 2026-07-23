const packageDeepImport = /^@passos\/[^/]+\/.+/u;

const noPackageDeepImports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require consumers to use a PassOS package public entry point.',
    },
    messages: {
      deepImport: 'Import from the package public entry point instead of "{{source}}".',
    },
    schema: [],
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (packageDeepImport.test(node.source.value)) {
          context.report({
            node: node.source,
            messageId: 'deepImport',
            data: { source: node.source.value },
          });
        }
      },
    };
  },
};

export const passosImportPolicy = {
  rules: {
    'no-package-deep-imports': noPackageDeepImports,
  },
};
