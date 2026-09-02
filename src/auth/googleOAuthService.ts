import { OAuth2Client } from 'google-auth-library';
import { ConfigService } from '../config/config.js';
import { TokenStore, GoogleTokens } from './tokenStore.js';
import { AuthenticationError, ConfigurationError, ErrorCodes } from '../errors/errors.js';

export class GoogleOAuthService {
  private oauth2Client: OAuth2Client;
  private tokenStore: TokenStore;
  private config: ConfigService;

  constructor(config: ConfigService, tokenStore: TokenStore) {
    this.config = config;
    this.tokenStore = tokenStore;
    
    const clientId = this.config.get('GOOGLE_CLIENT_ID' as any);
    const clientSecret = this.config.get('GOOGLE_CLIENT_SECRET' as any);
    const redirectUri = this.config.get('GOOGLE_REDIRECT_URI' as any);

    if (!clientId || !clientSecret || !redirectUri) {
      throw new ConfigurationError('Missing Google OAuth configuration');
    }

    this.oauth2Client = new OAuth2Client(
      clientId as string,
      clientSecret as string,
      redirectUri as string
    );
  }

  async initialize(): Promise<void> {
    // Optional initialization logic if needed
  }

  getAuthorizationUrl(): string {
    const gmailScopes = this.config.get('GOOGLE_GMAIL_SCOPES' as any) || 'https://www.googleapis.com/auth/gmail.compose';
    const docsScopes = this.config.get('GOOGLE_DOCS_SCOPES' as any) || 'https://www.googleapis.com/auth/documents';
    
    // Split spaces or commas if multiple scopes are provided in the string
    const scopes = [
        ...String(gmailScopes).split(/[\s,]+/),
        ...String(docsScopes).split(/[\s,]+/)
    ].filter(Boolean);

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: scopes,
    });
  }

  async handleCallback(authorizationCode: string): Promise<void> {
    try {
      const { tokens } = await this.oauth2Client.getToken(authorizationCode);
      const googleTokens: GoogleTokens = {
        access_token: tokens.access_token || '',
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date,
        token_type: tokens.token_type,
        scope: tokens.scope
      };
      
      await this.tokenStore.saveTokens(googleTokens);
      this.oauth2Client.setCredentials(tokens);
    } catch (error: any) {
      throw new AuthenticationError(ErrorCodes.AUTHENTICATION_REQUIRED, `Failed to handle OAuth callback: ${error.message}`);
    }
  }

  async getAuthenticatedClient(): Promise<OAuth2Client> {
    let tokens = await this.tokenStore.loadTokens();
    
    if (!tokens || !tokens.access_token) {
      throw new AuthenticationError(ErrorCodes.AUTHENTICATION_REQUIRED, 'No valid tokens found. Please authenticate first.');
    }

    this.oauth2Client.setCredentials({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expiry_date: tokens.expiry_date,
      token_type: tokens.token_type,
      scope: tokens.scope
    });

    const now = Date.now();
    const buffer = 5 * 60 * 1000; // 5 minutes
    if (tokens.expiry_date && tokens.expiry_date - buffer < now) {
      try {
        await this.refreshToken();
      } catch (error: any) {
        throw new AuthenticationError(ErrorCodes.TOKEN_REFRESH_FAILED, `Failed to refresh token: ${error.message}`);
      }
    }

    return this.oauth2Client;
  }

  async refreshToken(): Promise<void> {
    const tokens = await this.tokenStore.loadTokens();
    if (!tokens || !tokens.refresh_token) {
      throw new AuthenticationError(ErrorCodes.TOKEN_REFRESH_FAILED, 'No refresh token available to refresh access token.');
    }

    try {
      this.oauth2Client.setCredentials({
        refresh_token: tokens.refresh_token
      });
      const { credentials } = await this.oauth2Client.refreshAccessToken();
      
      const newTokens: GoogleTokens = {
        access_token: credentials.access_token || tokens.access_token,
        refresh_token: credentials.refresh_token || tokens.refresh_token,
        expiry_date: credentials.expiry_date,
        token_type: credentials.token_type,
        scope: credentials.scope
      };

      await this.tokenStore.saveTokens(newTokens);
      this.oauth2Client.setCredentials(credentials);
    } catch (error: any) {
      throw new AuthenticationError(ErrorCodes.TOKEN_REFRESH_FAILED, `Failed to refresh access token: ${error.message}`);
    }
  }

  async revokeAccess(): Promise<void> {
    const tokens = await this.tokenStore.loadTokens();
    if (tokens && tokens.access_token) {
      try {
        await this.oauth2Client.revokeToken(tokens.access_token);
      } catch (error) {
        console.error('Failed to revoke token with Google API, proceeding to delete local tokens anyway', error);
      }
    }
    await this.tokenStore.deleteTokens();
  }
}
