import { TokenStore, GoogleTokens } from './tokenStore.js';

export class EnvTokenStore implements TokenStore {
  private tokens: GoogleTokens | null = null;

  constructor(private tokensJsonString?: string) {
    if (this.tokensJsonString) {
      try {
        this.tokens = JSON.parse(this.tokensJsonString);
      } catch (e) {
        console.error('Failed to parse GOOGLE_TOKENS_JSON environment variable');
      }
    }
  }

  async saveTokens(tokens: GoogleTokens): Promise<void> {
    // In an ephemeral environment, we update tokens in memory.
    // If the server restarts, it will reload from the environment variable (which has the original refresh token)
    this.tokens = tokens;
  }

  async loadTokens(): Promise<GoogleTokens | null> {
    return this.tokens;
  }

  async deleteTokens(): Promise<void> {
    this.tokens = null;
  }

  async hasValidTokens(): Promise<boolean> {
    if (!this.tokens || !this.tokens.access_token) return false;
    
    if (this.tokens.expiry_date) {
      // Add a 5-minute buffer
      const now = Date.now();
      if (this.tokens.expiry_date - 300000 < now) {
        return false;
      }
    }
    return true;
  }
}
