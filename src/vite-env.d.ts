interface ImportMetaEnv {
  readonly DEV: boolean;
  readonly PROD: boolean;
  // tambahkan variabel lain jika ada
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}