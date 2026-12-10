const CONTEXTS = '(identity|project-management|imports)';
const FRAMEWORK =
  '(^|/node_modules/)(@nestjs/[^/]+|typeorm|pg|ioredis|bullmq|express|@types/express)(/|$)';
const ADAPTER_LAYERS = '/(infrastructure|presentation)/';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'Import cycles hide a wrong dependency direction; fix the direction (no forwardRef).',
      from: {},
      to: { circular: true },
    },
    {
      name: 'domain-is-plain-typescript',
      severity: 'error',
      comment:
        'Allow-list: domain imports only its own module domain and platform/domain. No framework, ORM, library, Node built-in or outer layer.',
      from: { path: `(^|/)src/(${CONTEXTS}/[^/]+|platform)/domain/`, pathNot: '\\.spec\\.ts$' },
      to: { pathNot: ['(^|/)src/$2/domain/', '(^|/)src/platform/domain/'] },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'An import that cannot be resolved (typo, broken alias) could hide a violation.',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'application-no-adapters',
      severity: 'error',
      comment:
        'application talks to the outside only through its ports; adapters are bound in *.module.ts.',
      from: { path: '/application/' },
      to: { path: ADAPTER_LAYERS },
    },
    {
      name: 'application-no-framework',
      severity: 'error',
      comment: 'Use cases are plain classes wired by factories; no NestJS, ORM or queue imports.',
      from: { path: '/application/' },
      to: { path: FRAMEWORK },
    },
    {
      name: 'infrastructure-no-presentation',
      severity: 'error',
      comment: 'Outbound adapters must not depend on inbound adapters.',
      from: { path: '/infrastructure/' },
      to: { path: '/presentation/' },
    },
    {
      name: 'presentation-no-infrastructure',
      severity: 'error',
      comment: 'Controllers/consumers call use cases, never repositories or ORM entities directly.',
      from: { path: '/presentation/' },
      to: { path: '/infrastructure/' },
    },
    {
      name: 'presentation-no-domain-internals',
      severity: 'error',
      comment:
        'Controllers/consumers go through application; from domain only error types (for the error filter).',
      from: { path: '/presentation/' },
      to: {
        path: '/domain/',
        pathNot: ['/domain/(errors(/|\\.ts$)|[^/]+\\.error\\.ts$)', '(^|/)src/platform/domain/'],
      },
    },
    {
      name: 'module-only-via-public-api',
      severity: 'error',
      comment:
        'Another module of the same context may be used only through its application/index.ts.',
      from: { path: `(^|/)src/${CONTEXTS}/([^/]+)/` },
      to: {
        path: '(^|/)src/$2/[^/]+/',
        pathNot: ['(^|/)src/$2/$3/', '(^|/)src/$2/[^/]+/application/index\\.ts$'],
      },
    },
    {
      name: 'context-only-via-public-api',
      severity: 'error',
      comment:
        'Another bounded context may be used only through a module application/index.ts (decision #51).',
      from: { path: `(^|/)src/${CONTEXTS}/` },
      to: {
        path: `(^|/)src/${CONTEXTS}/`,
        pathNot: ['(^|/)src/$2/', `(^|/)src/${CONTEXTS}/[^/]+/application/index\\.ts$`],
      },
    },
    {
      name: 'platform-no-contexts',
      severity: 'error',
      comment:
        'platform is the technical kernel; business contexts depend on it, never the other way round.',
      from: { path: '(^|/)src/platform/' },
      to: { path: `(^|/)src/${CONTEXTS}/` },
    },
  ],
  options: {
    doNotFollow: { path: ['node_modules', '/dist/'] },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
    },
    tsPreCompilationDeps: true,
    combinedDependencies: true,
  },
};
