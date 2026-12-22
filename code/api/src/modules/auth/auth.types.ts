export interface IssuedTokenPair {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
  expiresInSeconds: number;
}

export interface RefreshContext {
  ipAddress?: string;
  userAgent?: string;
  deviceName?: string;
}
