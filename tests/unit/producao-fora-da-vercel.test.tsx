// @vitest-environment jsdom
// @vitest-environment-options { "url": "https://rfgcorretora.com.br/" }
/**
 * Regressão 22/12/2026: o site saiu da Vercel (13/12) e GA4, Pixel e eventos
 * só ligavam com NEXT_PUBLIC_VERCEL_ENV, que só a Vercel define. Aqui o
 * endereço é o de produção (sem www) e a variável não existe.
 */
import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { MetaPixel } from '@/components/analytics/MetaPixel';
import { clearConsent, getConsent, setConsent } from '@/lib/consent';
import { trackEvent } from '@/lib/tracking';

vi.mock('next/script', () => ({
  default: ({ id, src }: { id?: string; src?: string }) => (
    <i data-script={id ?? src} />
  ),
}));

const scripts = (raiz: HTMLElement): (string | null)[] =>
  [...raiz.querySelectorAll('[data-script]')].map((el) => el.getAttribute('data-script'));

describe('medição em produção fora da Vercel', () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_VERCEL_ENV;
    clearConsent();
    expect(window.location.hostname).toBe('rfgcorretora.com.br');
  });

  it('trackEvent chega ao GA4 de quem autorizou análise', () => {
    setConsent({ analytics: true, marketing: false });
    window.gtag = vi.fn() as unknown as typeof window.gtag;
    trackEvent('scroll_depth', { percent: 50 });
    expect(window.gtag).toHaveBeenCalledWith('event', 'scroll_depth', { percent: 50 });
  });

  it('GA4 carrega para quem autorizou análise', () => {
    setConsent({ analytics: true, marketing: false });
    const { container } = render(<GoogleAnalytics gaId="G-TESTE" />);
    expect(scripts(container)).toContain('ga4-init');
  });

  it('GA4 NÃO carrega sem autorização e carrega assim que ela é dada', () => {
    const { container } = render(<GoogleAnalytics gaId="G-TESTE" />);
    expect(scripts(container)).toEqual([]);
    act(() => {
      setConsent({ analytics: true, marketing: false });
      window.dispatchEvent(new CustomEvent('rfg-consent-change'));
    });
    expect(scripts(container)).toContain('ga4-init');
  });

  it('GA4 NÃO carrega para quem recusou, nem na Vercel', () => {
    process.env.NEXT_PUBLIC_VERCEL_ENV = 'production';
    setConsent({ analytics: false, marketing: false });
    const { container } = render(<GoogleAnalytics gaId="G-TESTE" />);
    expect(scripts(container)).toEqual([]);
  });

  it('Meta Pixel carrega para quem autorizou marketing', () => {
    setConsent({ analytics: false, marketing: true });
    const { container } = render(<MetaPixel pixelId="123" />);
    expect(scripts(container)).toContain('meta-pixel-init');
  });

  it('Meta Pixel NÃO carrega para quem só autorizou análise', () => {
    setConsent({ analytics: true, marketing: false });
    const { container } = render(<MetaPixel pixelId="123" />);
    expect(scripts(container)).toEqual([]);
  });

  it('com o GA4 já carregado, quem recusa para de enviar evento', () => {
    window.gtag = vi.fn() as unknown as typeof window.gtag;
    setConsent({ analytics: true, marketing: false });
    trackEvent('scroll_depth', { percent: 25 });
    setConsent({ analytics: false, marketing: false });
    trackEvent('scroll_depth', { percent: 50 });
    expect(window.gtag).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['GA4', <GoogleAnalytics key="g" gaId="G-TESTE" />],
    ['Meta Pixel', <MetaPixel key="m" pixelId="123" />],
  ])('%s sai da página quando outra aba limpa o armazenamento', (_nome, componente) => {
    setConsent({ analytics: true, marketing: true });
    const { container } = render(componente);
    expect(scripts(container)).not.toEqual([]);
    act(() => {
      window.localStorage.clear();
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    });
    expect(scripts(container)).toEqual([]);
  });

  it('navegador que bloqueia o armazenamento não derruba a página', () => {
    const bloqueio = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    try {
      expect(getConsent()).toBeNull();
      const { container } = render(<GoogleAnalytics gaId="G-TESTE" />);
      expect(scripts(container)).toEqual([]);
    } finally {
      bloqueio.mockRestore();
    }
  });
});
