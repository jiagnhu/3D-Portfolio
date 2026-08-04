import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';

export const getSanityConfig = (env = {}) => {
    const projectId = env.VITE_SANITY_PROJECT_ID?.trim();
    if (!projectId) return null;

    return {
        projectId,
        dataset: env.VITE_SANITY_DATASET?.trim() || 'production',
        useCdn: true,
        apiVersion: '2024-03-01'
    };
};

const sanityConfig = getSanityConfig(import.meta.env ?? {});

export const isSanityConfigured = Boolean(sanityConfig);
export const sanityClient = sanityConfig ? createClient(sanityConfig) : null;

const builder = sanityClient ? createImageUrlBuilder(sanityClient) : null;

// Funkcja pomocnicza do generowania adresów URL obrazków z Sanity
export const urlFor = (source) => builder?.image(source) ?? null;

// Funkcja pomocnicza do zamiany domeny Sanity na proxy w Cloudflare
export const getProxyUrl = (imageBuilder) => {
    if (!imageBuilder) return null;
    const url = imageBuilder.url();
    if (url && typeof window !== 'undefined') {
        return url.replace('https://cdn.sanity.io', '/sanity-cdn');
    }
    return url;
};
