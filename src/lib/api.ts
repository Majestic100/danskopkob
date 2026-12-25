/**
 * Hvor serverlaget ligger. Tom betyder samme domæne som sitet (Vercel). Sættes
 * til en fuld adresse, hvis serverlaget ligger for sig, fx en Cloudflare
 * Worker. Se src/vite-env.d.ts.
 */
export const API_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "";
