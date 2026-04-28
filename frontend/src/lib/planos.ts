import type { PlanoTenant } from '@/types';

import { TRIAL_DIAS } from '@/lib/trial-constants';



export function normalizarPlano(raw: string | null | undefined): PlanoTenant {

  const u = String(raw || '').toUpperCase();

  return u === 'PRO' ? 'PRO' : 'FREE';

}



/** Recursos de nível profissional — usados no copy do PRO e no trial Essencial. */

export const DESTAQUES_EXPERIENCIA_PRO = [

  'Profissionais (barbeiros / funcionários) ilimitados',

  'Agenda, agendamentos, faturamento e relatórios completos',

  'Página pública, clientes, serviços, equipe e disponibilidade',

  'WhatsApp e demais integrações liberadas',

  'Experiência premium: mesma profundidade de uso do plano Profissional',

] as const;



export type PlanoInfo = {

  id: PlanoTenant;

  nome: string;

  /** Texto opcional no card (entre preço/detalhe e a lista de destaques). */

  tagline?: string;

  precoLabel: string;

  /** Texto opcional abaixo do preço (ex.: faixa de mercado). */

  precoDetalhe?: string;

  /** Selo curto acima do título (ex.: trial full access). */

  selo?: string;

  destaques: string[];

};



export const PLANOS: Record<PlanoTenant, PlanoInfo> = {

  FREE: {

    id: 'FREE',

    nome: 'Essencial',

    selo: `Trial ultra · ${TRIAL_DIAS} dias`,

    tagline: `Nos primeiros ${TRIAL_DIAS} dias a sua barbearia usa a plataforma com o mesmo acesso do plano Profissional: recursos, telas e limites idênticos ao PRO. Depois do teste, para continuar é preciso ativar o PRO com o suporte.`,

    precoLabel: `Grátis · ${TRIAL_DIAS} dias full`,

    precoDetalhe: 'Durante o trial não existe versão “capada”: é a experiência completa, nível premium.',

    destaques: [

      `Acesso integral (paridade 1:1 com o PRO) durante ${TRIAL_DIAS} dias`,

      ...DESTAQUES_EXPERIENCIA_PRO,

    ],

  },

  PRO: {

    id: 'PRO',

    nome: 'Profissional',

    selo: 'Produção contínua',

    precoLabel: 'R$ 44,90 / mês',

    destaques: [...DESTAQUES_EXPERIENCIA_PRO, 'Prioridade em novidades e suporte dedicado na operação'],

  },

};


