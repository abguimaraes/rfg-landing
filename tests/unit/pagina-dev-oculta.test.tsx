/**
 * Regressão 22/12/2026: /dev/components respondia 200 em rfgcorretora.com.br.
 * A trava dependia de NEXT_PUBLIC_VERCEL_ENV, que só existe na Vercel.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import DevComponentsPage from '@/app/dev/components/page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

describe('/dev/components', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('responde 404 em build de produção fora da Vercel', () => {
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', '');
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => DevComponentsPage()).toThrow('NEXT_NOT_FOUND');
  });

  it('continua disponível em desenvolvimento', () => {
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', '');
    vi.stubEnv('NODE_ENV', 'development');
    expect(() => DevComponentsPage()).not.toThrow();
  });
});
