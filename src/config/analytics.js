let analyticsInitialized = false;

export const getPostHogConfig = (env = {}) => {
    const key = env.VITE_POSTHOG_KEY?.trim();
    if (!key) return null;

    const host = env.VITE_POSTHOG_HOST?.trim();
    return {
        key,
        options: {
            ...(host ? { api_host: host } : {}),
            person_profiles: 'identified_only'
        }
    };
};

export const initializeAnalytics = (client, env = import.meta.env ?? {}) => {
    if (analyticsInitialized) return true;

    const config = getPostHogConfig(env);
    if (!config) return false;

    client.init(config.key, config.options);
    analyticsInitialized = true;
    return true;
};

export const captureAnalytics = (client, eventName, properties) => {
    if (!analyticsInitialized) return false;
    client.capture(eventName, properties);
    return true;
};
