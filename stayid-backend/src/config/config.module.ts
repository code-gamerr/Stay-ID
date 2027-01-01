import { existsSync } from 'node:fs';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { resolve } from 'node:path';

/** Repo root `.env` (when API runs from `stayid-backend/` or monorepo root). */
function resolveRootEnvFile(): string | undefined {
  let dir = process.cwd();
  for (let depth = 0; depth < 6; depth += 1) {
    const envFile = resolve(dir, '.env');
    if (existsSync(envFile) && existsSync(resolve(dir, 'stayid-backend'))) {
      return envFile;
    }
    const parent = resolve(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  const fallback = resolve(process.cwd(), '../.env');
  return existsSync(fallback) ? fallback : undefined;
}

const rootEnv = resolveRootEnvFile();

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: rootEnv ? [rootEnv] : undefined,
      ignoreEnvFile: !rootEnv || process.env.NODE_ENV === 'production',
    }),
  ],
  exports: [ConfigModule],
})
export class AppConfigModule {}
