// Base da API: remove barra final se houver para evitar "//artigos"
export const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:3333/api'
).replace(/\/+$/, '');
