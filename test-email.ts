import { GmailService } from './src/services/gmailService';
import { MimeBuilder } from './src/services/mimeBuilder';

import { GoogleOAuthService } from './src/auth/googleOAuthService';
import { EnvTokenStore } from './src/auth/envTokenStore';
import { LocalTokenStore } from './src/auth/localTokenStore';
import { EmailValidator } from './src/validation/emailValidator';
import { logger } from './src/config/logger';
import { GoogleOAuthService } from './src/auth/googleOAuthService';
import { EnvTokenStore } from './src/auth/envTokenStore';
import { LocalTokenStore } from './src/auth/localTokenStore';
import { EmailValidator } from './src/validation/emailValidator';
import { logger } from './src/config/logger';
import { configService } from './src/config/config';

import fs from 'fs';

async function test() {
  const tokenString = fs.readFileSync('tokens.json/tokens.json', 'utf8');
  const authService = new GoogleOAuthService(configService, new EnvTokenStore(tokenString));
  const service = new GmailService(authService, EmailValidator, logger);
  try {
    const result = await service.sendEmail({
      to: ['cctobrahma@gmail.com'],
      subject: 'Test email from local script',
      body: 'Hello world',
      isHtml: false
    });
    console.log('Success:', result);
  } catch (err) {
    console.error('Error sending email:', err);
    if (err.response) {
      console.error(err.response.data);
    }
  }
}

test();
