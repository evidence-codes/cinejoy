const SITE = 'https://cinejoy.pk/';

// Development builds can point at a local test site. Release builds ignore this.
export const HOME_URL = (__DEV__ && process.env.EXPO_PUBLIC_HOME_URL) || SITE;
