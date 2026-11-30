import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { expect } from './fixtures';

/** Runs axe and fails on the impact levels the project cares about. */
export async function expectNoSeriousViolations(page: Page, context: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical');
  const summary = blocking.map((violation) => {
    const nodes = violation.nodes.map((node) => `  - ${node.target.join(' ')}: ${node.failureSummary ?? ''}`).join('\n');
    return `[${violation.impact}] ${violation.id}: ${violation.help}\n${nodes}`;
  });

  expect(blocking, `axe found blocking issues on ${context}:\n${summary.join('\n\n')}`).toEqual([]);
}
