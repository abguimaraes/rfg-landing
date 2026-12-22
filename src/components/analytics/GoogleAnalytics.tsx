'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { hasConsent, CONSENT_STORAGE_KEY } from '@/lib/consent';
import { isProductionSite } from '@/lib/environment';

export interface GoogleAnalyticsProps {
  /** GA4 Measurement ID — `G-XXXXXXXXXX`. */
  gaId?: string;
}

/**
 * GA4 loader — Story 1.2 (AC-11, FR-041, FR-048).
 *
 * **Gate:** só monta os scripts no site de produção, com `gaId` presente E
 * `consent.analytics === true`, como prometem o banner e a Política de
 * Privacidade (seção 8, "opt-in"). Reage à decisão do visitante do mesmo jeito
 * que o `MetaPixel`. Mantém `anonymize_ip: true`.
 */
export function GoogleAnalytics({ gaId }: GoogleAnalyticsProps) {
  const [allowed, setAllowed] = useState<boolean>(false);

  useEffect(() => {
    const evaluate = (): void => {
      const permitido = isProductionSite() && hasConsent('analytics');
      // Desmontar o <Script> não para o gtag já carregado, que envia eventos
      // sozinho (rolagem, saída). Esta é a chave oficial do Google para isso.
      if (gaId) {
        (window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`] = !permitido;
      }
      setAllowed(permitido);
    };
    evaluate();

    const onStorage = (event: StorageEvent): void => {
      // `key` nulo: outra aba limpou o armazenamento inteiro.
      if (event.key === null || event.key === CONSENT_STORAGE_KEY) evaluate();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('rfg-consent-change', evaluate);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('rfg-consent-change', evaluate);
    };
  }, [gaId]);

  if (!gaId || !allowed) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        window.gtag = gtag;
        gtag('js', new Date());
        gtag('config', '${gaId}', { anonymize_ip: true });
      `}</Script>
    </>
  );
}
