/**
 * Sustituye a @supabase/realtime-js en el build (vite.config.ts). La app no usa Realtime y supabase-js lo
 * incluye siempre: son unos 17 kB comprimidos del arranque. Si algún día hace falta, basta con quitar el alias.
 */
export class RealtimeClient {
  setAuth(): Promise<void> {
    return Promise.resolve()
  }
}
