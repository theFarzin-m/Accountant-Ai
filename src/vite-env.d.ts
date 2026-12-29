/// <reference types="vite/client" />

// تعریف مستقل برای جلوگیری از خطای ImportMeta.env در TypeScript
// حتی اگر تعریف‌های Vite به‌درستی از طریق type reference بارگذاری نشوند.
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
