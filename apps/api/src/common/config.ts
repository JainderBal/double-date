export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name} (see apps/api/.env.example)`);
  return value;
}

export function webOrigins(): string[] {
  return (process.env.WEB_ORIGIN ?? 'http://localhost:5173').split(',').map((s) => s.trim());
}
