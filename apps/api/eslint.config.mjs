// The layer rules from the design, enforced by lint.
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**'] },
  { files: ['src/**/*.ts'], languageOptions: { parser: tseslint.parser } },
  {
    files: ['src/**/*.controller.ts', 'src/**/*.gateway.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['**/*.repository', '@prisma/client', '@anthropic-ai/sdk'],
          message: 'Controllers call services only.',
        }],
      }],
    },
  },
  {
    files: ['src/**/*.service.ts'],
    // PrismaService is the database connection itself, not a domain service.
    ignores: ['src/common/prisma.service.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['@prisma/client', '@anthropic-ai/sdk', 'jose'],
          message: 'Services reach the database and outside APIs through repositories and clients.',
        }],
      }],
    },
  },
);
