import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import dotenv from 'dotenv';

dotenv.config();

// Usage: npx tsx test-client.ts [SERVER_URL] [API_KEY]
// If arguments are missing, it defaults to localhost
async function testRemoteServer() {
  const serverUrl = process.argv[2] || "http://localhost:3000/sse";
  const apiKey = process.argv[3] || process.env.API_KEY || "my-super-secret-key";

  console.log(`🔌 Connecting to MCP Server at: ${serverUrl}`);
  
  // Create URL object and append API key
  const url = new URL(serverUrl);
  if (apiKey) {
    url.searchParams.append("key", apiKey);
  }

  // Pass the API key in the headers for POST requests, and in the URL for the GET request
  const transport = new SSEClientTransport(url, {
    requestInit: {
      headers: {
        "x-api-key": apiKey
      }
    }
  });  
  const client = new Client(
    { name: "test-client", version: "1.0.0" },
    { capabilities: {} }
  );

  try {
    console.log("⏳ Initializing connection...");
    await client.connect(transport);
    console.log("✅ Connected successfully!\n");

    // Test 1: List Tools
    console.log("🔍 Fetching available tools...");
    const tools = await client.listTools();
    
    console.log(`Found ${tools.tools.length} tools:`);
    tools.tools.forEach(tool => {
      console.log(`  - ${tool.name}: ${tool.description?.substring(0, 50)}...`);
    });

    console.log("\n✉️ Sending test email...");
    const result = await client.callTool({
      name: "gmail_send_email",
      arguments: {
        to: ["cctobrahma@gmail.com"],
        subject: "Hello! (SARIF attachment test)",
        body: "Hello!",
        attachments: [{
          filename: "test-report.sarif",
          mimeType: "application/sarif+json",
          contentBase64: Buffer.from(JSON.stringify({
            version: "2.1.0",
            $schema: "https://json.schemastore.org/sarif-2.1.0.json",
            runs: [{ tool: { driver: { name: "test-tool", version: "1.0" } }, results: [] }]
          })).toString("base64")
        }]
      }
    });
    console.log("Result:", JSON.stringify(result, null, 2));

    console.log("\n✅ Test complete! The server is fully functional.");
    process.exit(0);
    
  } catch (error) {
    console.error("❌ Failed to connect or execute:", error);
    process.exit(1);
  }
}

testRemoteServer();
