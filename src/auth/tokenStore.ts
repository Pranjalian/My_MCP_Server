export interface GoogleTokens {
  access_token: string;
  refresh_token?: string | null;
  expiry_date?: number | null;
  token_type?: string | null;
  scope?: string;
}

export interface TokenStore {
  saveTokens(tokens: GoogleTokens): Promise<void>;
  loadTokens(): Promise<GoogleTokens | null>;
  deleteTokens(): Promise<void>;
  hasValidTokens(): Promise<boolean>;
}
