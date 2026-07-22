/**
 * Typed access to EXPO_PUBLIC_* environment variables.
 *
 * Only variables prefixed with EXPO_PUBLIC_ are inlined into the client
 * bundle by Expo — see .env.example. Anything without that prefix stays
 * server/build-only and is not readable here.
 */
export interface Env {
  supabaseUrl: string;
  supabaseAnonKey: string;
  environment: 'development' | 'staging' | 'production';
}

function readEnv(): Env {
  const environment = process.env.EXPO_PUBLIC_ENV;

  return {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
    environment:
      environment === 'staging' || environment === 'production' ? environment : 'development',
  };
}

export const env: Env = readEnv();
