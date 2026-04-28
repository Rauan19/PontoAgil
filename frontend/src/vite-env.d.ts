/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** Só dígitos com DDI (ex.: 5511999999999). Monta link wa.me com texto padrão. */
  readonly VITE_SUPPORT_WHATSAPP?: string;
  /** Se definido, substitui o link montado pelo número (URL completa do WhatsApp). */
  readonly VITE_SUPPORT_WHATSAPP_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
