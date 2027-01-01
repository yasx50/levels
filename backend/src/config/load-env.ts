// auth.ts reads its settings while it is being imported, which is before
// ConfigModule loads .env. Real environment variables always take priority.
try {
  process.loadEnvFile();
} catch {
  // No .env file, for example in production.
}
