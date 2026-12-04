/**
 * Graph-integrity & schema validation CLI (spec §7).
 *
 * Usage: npm run validate:trees
 * Exits non-zero if any tree fails, so CI can gate merges on it.
 *
 * Note: this script and its imports only use type-only imports for the "@/*"
 * alias, so it runs standalone under tsx without bundler alias resolution.
 */
import { diagnosticTrees } from "../src/data/trees/index";
import {
  validateAllTrees,
  validateRegistry,
  type TreeValidationIssue,
} from "../src/lib/diagnostics/validator";

function printIssues(issues: readonly TreeValidationIssue[]): void {
  for (const issue of issues) {
    const at = issue.nodeId ? ` [${issue.nodeId}]` : "";
    console.error(`   ${issue.code}${at}: ${issue.message}`);
  }
}

function main(): void {
  const results = validateAllTrees(diagnosticTrees);
  const registryIssues = validateRegistry(diagnosticTrees);
  let failures = 0;

  for (const result of results) {
    if (result.ok) {
      console.log(`✓ ${result.treeId}: graph integrity OK`);
      continue;
    }
    failures += 1;
    console.error(`✗ ${result.treeId}: ${result.issues.length} issue(s)`);
    printIssues(result.issues);
  }

  if (registryIssues.length > 0) {
    failures += 1;
    console.error(`✗ registry: ${registryIssues.length} issue(s)`);
    printIssues(registryIssues);
  }

  console.log(
    failures === 0
      ? `All ${results.length} diagnostic trees passed validation.`
      : `${failures} tree(s) or the registry failed validation.`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

main();
