// Cloudflare Worker: serveix la web estàtica (carpeta public/) i la ruta /api/immobles (lectura de l'XML d'Inmovilla).
import handler, { setEnv } from './netlify/functions/immobles.mjs';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/immobles') {
      setEnv(env);
      return handler();
    }
    return env.ASSETS.fetch(request);
  },
};
