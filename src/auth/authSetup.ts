import http from 'http';
import url from 'url';
import { ConfigService } from '../config/config.js';
import { LocalTokenStore } from './localTokenStore.js';
import { GoogleOAuthService } from './googleOAuthService.js';

async function main() {
  const config = new ConfigService();
  const tokenStore = new LocalTokenStore(config.get('TOKEN_STORE_LOCATION' as any) as string || './tokens');
  const authService = new GoogleOAuthService(config, tokenStore);

  const authUrl = authService.getAuthorizationUrl();
  console.log('Please open the following URL in your browser to authenticate:');
  console.log(authUrl);

  const redirectUri = config.get('GOOGLE_REDIRECT_URI' as any) as string || 'http://localhost:3000/oauth/callback';
  const portMatch = redirectUri.match(/:(\d+)/);
  const port = portMatch ? parseInt(portMatch[1], 10) : 3000;

  const server = http.createServer(async (req, res) => {
    try {
      if (req.url && req.url.startsWith('/oauth/callback')) {
        const query = url.parse(req.url, true).query;
        const code = query.code as string;

        if (code) {
          await authService.handleCallback(code);
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end('<h1>Authentication successful!</h1><p>You can close this window now.</p>');
          console.log('Authentication successful. Tokens saved.');
        } else {
          res.writeHead(400, { 'Content-Type': 'text/html' });
          res.end('<h1>Authentication failed</h1><p>No code found in the query string.</p>');
          console.error('Authentication failed: no code provided.');
        }
        
        server.close(() => {
          process.exit(0);
        });
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'text/html' });
      res.end('<h1>Internal Server Error</h1><p>Check console for details.</p>');
      console.error('Error during callback handling:', error);
      server.close(() => {
        process.exit(1);
      });
    }
  });

  server.listen(port, () => {
    console.log(`Listening for callback on port ${port}...`);
  });
}

main().catch(error => {
  console.error('Setup failed:', error);
  process.exit(1);
});
