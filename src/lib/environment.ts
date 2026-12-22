/**
 * Diz se o código roda no site de produção (FR-048, Risco R5).
 *
 * O sinal é o endereço aberto no navegador, igual ao de `NEXT_PUBLIC_SITE_URL`
 * (com ou sem `www`), porque a hospedagem pode mudar. `NEXT_PUBLIC_VERCEL_ENV`
 * só existe na Vercel e continua aceito. No servidor, sem a Vercel, devolve
 * `false`: chame dentro de efeito ou evento no cliente.
 */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.rfgcorretora.com.br';

const semWww = (host: string): string => host.toLowerCase().replace(/^www\./, '');

export function isProductionSite(): boolean {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === 'production') return true;
  if (typeof window === 'undefined') return false;
  try {
    return semWww(window.location.hostname) === semWww(new URL(SITE_URL).hostname);
  } catch {
    return false;
  }
}
