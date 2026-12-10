export const DISPOSABLE_TEST_DATABASE_URL = "file:/tmp/faultflow-v0.9.1-test.db";

export function assertDisposableTestDatabase(url: string): void {
  const sqlitePath = url.startsWith("file:") ? url.slice("file:".length) : "";
  if (!sqlitePath.startsWith("/tmp/") || sqlitePath === "/data/prod.db") {
    throw new Error("Tests may only use a disposable SQLite database under /tmp.");
  }
}

assertDisposableTestDatabase(DISPOSABLE_TEST_DATABASE_URL);
