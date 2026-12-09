// Cloudflare Pages Function: serveix /api/immobles amb la mateixa lògica que la de Netlify (netlify/functions/immobles.mjs).
// Variables opcionals (Cloudflare → Settings → Variables): INMOVILLA_XML_URL i INMOVILLA_HIDE_STATES.
import handler, { setEnv } from '../../netlify/functions/immobles.mjs';

export const onRequestGet = ({ env }) => {
  setEnv(env);
  return handler();
};
