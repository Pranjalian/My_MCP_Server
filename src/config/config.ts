import dotenv from 'dotenv';
import { Config, ConfigSchema } from './config.schema.js';
import { ConfigurationError } from '../errors/errors.js';

export class ConfigService {
  private config: Config;

  constructor() {
    this.config = this.load();
  }

  private load(): Config {
    const originalConsoleLog = console.log;
    console.log = () => {}; // suppress dotenv output
    dotenv.config();
    console.log = originalConsoleLog;
    return this.validate();
  }

  public get<K extends keyof Config>(key: K): Config[K] {
    return this.config[key];
  }

  private validate(): Config {
    const result = ConfigSchema.safeParse(process.env);
    if (!result.success) {
      const missingVars = result.error.issues.map((err: any) => `${err.path.join('.')}: ${err.message}`).join(', ');
      throw new ConfigurationError(`Missing or invalid configuration variables: ${missingVars}`);
    }
    return result.data;
  }

  public getProfile(): 'development' | 'production' {
    return process.env.NODE_ENV === 'production' ? 'production' : 'development';
  }
}

export const configService = new ConfigService();
