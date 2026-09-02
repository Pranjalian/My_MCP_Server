import fs from 'fs/promises';
import path from 'path';
import { TokenStore, GoogleTokens } from './tokenStore.js';

export class LocalTokenStore implements TokenStore {
  constructor(private storagePath: string) {}

  private getFilePath(): string {
    return path.join(this.storagePath, 'tokens.json');
  }

  async saveTokens(tokens: GoogleTokens): Promise<void> {
    try {
      await fs.mkdir(this.storagePath, { recursive: true });
      await fs.writeFile(this.getFilePath(), JSON.stringify(tokens, null, 2), { mode: 0o600 });
    } catch (error) {
      console.error('Failed to save tokens', error);
      throw error;
    }
  }

  async loadTokens(): Promise<GoogleTokens | null> {
    try {
      const data = await fs.readFile(this.getFilePath(), 'utf-8');
      return JSON.parse(data) as GoogleTokens;
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return null;
      }
      console.error('Failed to load tokens', error);
      return null;
    }
  }

  async deleteTokens(): Promise<void> {
    try {
      await fs.unlink(this.getFilePath());
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        console.error('Failed to delete tokens', error);
      }
    }
  }

  async hasValidTokens(): Promise<boolean> {
    const tokens = await this.loadTokens();
    if (!tokens || !tokens.access_token) {
      return false;
    }
    
    if (tokens.expiry_date) {
      // Add a 5-minute buffer
      const now = Date.now();
      if (tokens.expiry_date - 300000 < now) {
        return false;
      }
    }
    return true;
  }
}
