import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkDependencies,
  checkPluginVersion,
  checkReleaseAge,
  checkVersionConstant,
  checkWorkflow,
  findEffectLeaks,
  findEscapedBackticks,
  relativeLinks,
  VERSION_FILES,
  workflowTriggers,
} from '../lib/invariants.mjs';

describe('findEffectLeaks', () => {
  it('flags static and dynamic Effect imports in declarations', () => {
    const dts = `import type { Effect } from 'effect';\nexport declare const x: import("@effect/platform").HttpClient;`;
    const errors = findEffectLeaks('index.d.ts', dts);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('0015-runtime-size-spike.md');
  });

  it('accepts plain declarations', () => {
    expect(findEffectLeaks('index.d.ts', `export declare function f(): Promise<void>;`)).toEqual(
      [],
    );
  });
});

describe('findEscapedBackticks', () => {
  it('flags an escaped backtick in a doc comment', () => {
    const dts =
      '/** The template tag: `html\\`<p>${s.text}</p>\\``. */\nexport declare function html(): void;';
    const errors = findEscapedBackticks('template.d.ts', dts);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('template.d.ts');
  });

  it('accepts double-backtick spans and escapes outside comments', () => {
    const dts =
      '/** The template tag: `` html`<p>${s.text}</p>` ``. */\nexport declare const t: "\\`";';
    expect(findEscapedBackticks('template.d.ts', dts)).toEqual([]);
  });
});

describe('checkDependencies', () => {
  it('rejects effect in any package', () => {
    const errors = checkDependencies('packages/http/package.json', {
      name: '@gyral/http',
      dependencies: { effect: '^4.0.0' },
    });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('ADR 0015');
  });

  it('keeps @gyral/core free of runtime dependencies besides the allowlist', () => {
    const manifest = {
      name: '@gyral/core',
      dependencies: { '@standard-schema/spec': '1.1.0', 'left-pad': '1.0.0' },
    };
    const errors = checkDependencies('packages/core/package.json', manifest);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('left-pad');
  });

  it('accepts the real core manifest shape', () => {
    const manifest = JSON.parse(readFileSync('packages/core/package.json', 'utf8'));
    expect(checkDependencies('packages/core/package.json', manifest)).toEqual([]);
  });

  it('takes core as an exact-version peer in every other package', () => {
    const peer = { name: '@gyral/http', peerDependencies: { '@gyral/core': 'workspace:*' } };
    expect(checkDependencies('packages/http/package.json', peer)).toEqual([]);
    const dependency = { name: '@gyral/http', dependencies: { '@gyral/core': 'workspace:*' } };
    expect(checkDependencies('packages/http/package.json', dependency)).toEqual([
      expect.stringContaining('0033-core-peer.md'),
    ]);
    const range = { name: '@gyral/http', peerDependencies: { '@gyral/core': 'workspace:^' } };
    expect(checkDependencies('packages/http/package.json', range)).toHaveLength(1);
    for (const pkg of ['devtools', 'http', 'router', 'ssr', 'testing', 'time']) {
      const file = `packages/${pkg}/package.json`;
      expect(checkDependencies(file, JSON.parse(readFileSync(file, 'utf8')))).toEqual([]);
    }
  });

  it("checks core's version in every entry point that loads core (G0016)", () => {
    // Entry points that never import core: Node-only helpers and the Vitest config plugin.
    const coreFree = ['ssr/./static', 'ssr/./node', 'testing/./vitest'];
    for (const pkg of ['devtools', 'http', 'router', 'ssr', 'testing', 'time']) {
      const manifest = JSON.parse(readFileSync(`packages/${pkg}/package.json`, 'utf8'));
      // Bundlers keep the check only because core.ts is declared as having side effects.
      expect(manifest.sideEffects).toEqual(
        expect.arrayContaining(['./src/core.ts', './dist/core.js']),
      );
      for (const [entry, source] of Object.entries(manifest.exports)) {
        if (coreFree.includes(`${pkg}/${entry}`)) continue;
        const text = readFileSync(join(`packages/${pkg}`, source), 'utf8');
        expect(text, `${pkg} ${entry}`).toMatch(/^import '\.\/core\.js';$/m);
      }
    }
  });

  it('allows only optional build-time peers in @gyral/core (vite, parse5, eslint)', () => {
    const errors = checkDependencies('packages/core/package.json', {
      name: '@gyral/core',
      peerDependencies: {
        react: '^19.0.0',
        parse5: '^8.0.0',
        vite: '^8.0.0',
        eslint: '^10.0.0',
        jsdom: '^26.0.0',
      },
      peerDependenciesMeta: { parse5: { optional: true } },
    });
    expect(errors).toHaveLength(4);
    expect(errors[0]).toContain('Remove the "react" peer');
    expect(errors[1]).toContain('"vite" must be optional');
    expect(errors[2]).toContain('"eslint" must be optional');
    expect(errors[3]).toContain('Remove the "jsdom" peer');
  });
});

describe('workflow triggers', () => {
  it('reads block, inline and list forms', () => {
    expect(
      workflowTriggers('on:\n  workflow_dispatch:\n  push:\n    branches: [main]\njobs:\n'),
    ).toEqual(['workflow_dispatch', 'push']);
    expect(workflowTriggers('on: push\n')).toEqual(['push']);
    expect(workflowTriggers('on: [push, pull_request]\n')).toEqual(['push', 'pull_request']);
  });

  const ci =
    'on:\n  push:\n  pull_request:\n  workflow_dispatch:\npermissions:\n  contents: read\njobs:\n';

  it('lets only ci.yml run on push and pull_request', () => {
    expect(checkWorkflow('.github/workflows/ci.yml', ci)).toEqual([]);
    expect(checkWorkflow('.github/workflows/other.yml', 'on:\n  push:\n')).toHaveLength(1);
    expect(checkWorkflow('other.yml', 'on:\n  workflow_dispatch:\njobs:\n')).toEqual([]);
    expect(checkWorkflow('ci.yml', ci.replace('  push:\n', '  schedule:\n'))).toHaveLength(1);
  });

  it('never allows pull_request_target', () => {
    const errors = checkWorkflow('ci.yml', ci.replace('pull_request:', 'pull_request_target:'));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('untrusted');
  });

  it('requires a read-only token in ci.yml', () => {
    expect(
      checkWorkflow('ci.yml', ci.replace('  contents: read\n', '  contents: write\n')),
    ).toHaveLength(1);
  });

  it('keeps release.yml manual and behind the npm environment', () => {
    const release = 'on:\n  workflow_dispatch:\njobs:\n  publish:\n    environment: npm\n';
    expect(checkWorkflow('release.yml', release)).toEqual([]);
    expect(checkWorkflow('release.yml', release.replace('workflow_dispatch', 'push'))).toHaveLength(
      1,
    );
    expect(
      checkWorkflow('release.yml', release.replace('    environment: npm\n', '')),
    ).toHaveLength(1);
  });
});

describe('checkReleaseAge', () => {
  const workspace = 'packages:\n  - packages/*\nminimumReleaseAge: 20160\n';
  const dependabot =
    'version: 2\nupdates:\n' +
    '  - package-ecosystem: npm\n    cooldown:\n      default-days: 14\n' +
    '  - package-ecosystem: github-actions\n    cooldown:\n      default-days: 14\n';
  const dockerfile =
    'FROM node\n# npm install needs an age\n' +
    'RUN npm install --global --min-release-age=14 /tmp/a.tgz \\\n    && rm /tmp/a.tgz\n';

  it('accepts two weeks in pnpm, every Dependabot ecosystem and the MCP image', () => {
    expect(checkReleaseAge(workspace, dependabot, dockerfile)).toEqual([]);
  });

  it('rejects a missing or shorter pnpm age', () => {
    expect(checkReleaseAge('packages: []\n', dependabot, dockerfile)).toHaveLength(1);
    expect(
      checkReleaseAge(workspace.replace('20160', '1440'), dependabot, dockerfile),
    ).toHaveLength(1);
  });

  it('names each ecosystem without a two-week cooldown', () => {
    const errors = checkReleaseAge(
      workspace,
      dependabot.replace(
        '    cooldown:\n      default-days: 14\n  - package-ecosystem: g',
        '  - package-ecosystem: g',
      ),
      dockerfile,
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"npm"');
    expect(checkReleaseAge(workspace, dependabot.replace(/14/g, '3'), dockerfile)).toHaveLength(2);
  });

  it('rejects an image install without the age, or with a shorter one', () => {
    const errors = checkReleaseAge(
      workspace,
      dependabot,
      dockerfile.replace(' --min-release-age=14', ''),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('npm install --global /tmp/a.tgz');
    expect(checkReleaseAge(workspace, dependabot, dockerfile.replace('=14', '=3'))).toHaveLength(1);
    const second = `${dockerfile}RUN npm ci\n`;
    expect(checkReleaseAge(workspace, dependabot, second)).toHaveLength(1);
  });

  it('holds for this repository', () => {
    expect(
      checkReleaseAge(
        readFileSync('pnpm-workspace.yaml', 'utf8'),
        readFileSync('.github/dependabot.yml', 'utf8'),
        readFileSync('deploy/mcp/Dockerfile', 'utf8'),
      ),
    ).toEqual([]);
  });
});

describe('relativeLinks', () => {
  it('keeps relative targets only, without anchors', () => {
    expect(relativeLinks('[a](docs/x.md#y) [b](https://e.com) [c](#top)')).toEqual(['docs/x.md']);
  });
});

describe('checkPluginVersion', () => {
  const marketplace = (version) => ({ plugins: [{ name: 'gyral', version }] });

  it('accepts a plugin at the release version', () => {
    expect(checkPluginVersion(marketplace('0.3.6'), '0.3.6')).toEqual([]);
  });

  it('names a plugin left at another version', () => {
    expect(checkPluginVersion(marketplace('0.1.0'), '0.3.6')).toEqual([
      expect.stringContaining('plugin "gyral" is version 0.1.0, but the release is 0.3.6'),
    ]);
  });

  it('holds for the committed marketplace', () => {
    const release = JSON.parse(readFileSync('packages/core/package.json', 'utf8')).version;
    const file = JSON.parse(readFileSync('.claude-plugin/marketplace.json', 'utf8'));
    expect(checkPluginVersion(file, release)).toEqual([]);
  });
});

describe('checkVersionConstant', () => {
  const file = 'packages/core/src/view/version.ts';

  it('accepts a VERSION at the release version', () => {
    expect(checkVersionConstant(file, "export const VERSION = '0.3.7';\n", '0.3.7')).toEqual([]);
  });

  it('names a VERSION left at another version, or missing', () => {
    expect(checkVersionConstant(file, "export const VERSION = '0.3.6';\n", '0.3.7')).toEqual([
      expect.stringContaining(`${file}: VERSION is 0.3.6, but the release is 0.3.7`),
    ]);
    expect(checkVersionConstant(file, '', '0.3.7')).toEqual([
      expect.stringContaining('VERSION is missing'),
    ]);
  });

  it("holds for core's and every package's committed source", () => {
    const release = JSON.parse(readFileSync('packages/core/package.json', 'utf8')).version;
    expect(VERSION_FILES).toHaveLength(7);
    for (const f of VERSION_FILES) {
      expect(checkVersionConstant(f, readFileSync(f, 'utf8'), release)).toEqual([]);
    }
  });
});
