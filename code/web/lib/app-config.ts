function withoutTrailingSlash(value: string) {
  return value.replace(/\/+$/, "");
}

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4003";

export const appConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME ?? "GlamSync",
  url: withoutTrailingSlash(appUrl),
  apiUrl: withoutTrailingSlash(apiUrl),
  apiPrefix: process.env.NEXT_PUBLIC_API_PREFIX ?? "/api/v1",
} as const;

/** Full URL of a Fastify endpoint, including base URL and API prefix. */
export function apiEndpointUrl(path: string): string {
  return `${appConfig.apiUrl}${appConfig.apiPrefix}${path}`;
}
