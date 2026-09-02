import { MCPServerApp } from './server/mcpServer.js';

async function main() {
  try {
    const app = new MCPServerApp();
    await app.start();

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      await app.shutdown();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      await app.shutdown();
      process.exit(0);
    });
  } catch (error) {
    console.error('Failed to start MCP server:', error);
    process.exit(1);
  }
}

main();
