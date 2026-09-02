# Railway Deployment Plan for MCP Server

This document outlines the steps required to deploy the MCP server onto [Railway](https://railway.app/). 

## Prerequisites
1. **Railway Account**: Sign up at [Railway.app](https://railway.app/).
2. **GitHub Account**: Ensure your project is hosted on a GitHub repository (recommended for seamless CI/CD). Alternatively, you can use the Railway CLI to deploy directly from your local machine.
3. **Environment Variables**: Have your Google API credentials and any other required secrets ready.

## Deployment Steps

### 1. Push Code to GitHub
If your code isn't already on GitHub, initialize a repository, commit your changes, and push it to GitHub. Railway will connect to this repository and automatically deploy whenever you push new changes to the main branch.

### 2. Create a New Railway Project
1. Go to your Railway Dashboard.
2. Click **New Project**.
3. Select **Deploy from GitHub repo**.
4. Select the repository containing your MCP server.

### 3. Build Configuration
Railway will automatically detect the `Dockerfile` present in the root directory.
1. The builder will use the `Dockerfile` to construct the image in two stages:
   - **Builder stage**: Installs all dependencies (including devDependencies) and compiles TypeScript using `npm run build`.
   - **Production stage**: Copies the built `dist` folder and `node_modules` into a slim, secure Node.js 20 environment running as a non-root user (`mcpuser`).
2. No further configuration is needed for the build process, as Railway natively supports Dockerfile deployments.

### 4. Configure Environment Variables
Your application likely relies on local `.env` files or credentials files (like `credentials.json` and `tokens.json`). In Railway, these should be securely passed as environment variables.
1. Go to the **Variables** tab in your Railway project dashboard.
2. Add all variables defined in your `.env.example` file.
3. **Handling Credentials**: If your application expects a `credentials.json` file on the filesystem, you have two options:
   - **Option A (Recommended)**: Refactor your code to accept Google credentials via environment variables (e.g., `GOOGLE_APPLICATION_CREDENTIALS_JSON` containing stringified JSON).
   - **Option B**: Use Railway's variable substitution to create the file at runtime or mount a volume if you have persistent credentials.

### 5. Network & Transport Considerations (Crucial)
MCP servers typically communicate over standard input/output (`stdio`) when run locally. However, when deployed remotely to a platform like Railway, the server needs to communicate over HTTP using Server-Sent Events (SSE) or WebSockets.

*   **Action Required**: Ensure your `src/index.ts` is configured to start an HTTP server (e.g., using Express) and utilizes the `@modelcontextprotocol/sdk` SSE transport adapter.
*   **Port Configuration**: Railway injects a `PORT` environment variable. Ensure your server listens on this dynamic port:
    ```javascript
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
    ```
*   Once configured to listen on a port, Railway will automatically generate a public domain for your service (or you can set a custom domain in the **Settings** > **Networking** tab).

### 6. Verify Deployment
1. Check the **Deployments** tab to monitor the build and deployment logs.
2. Once the deployment is marked as **Active**, copy the public URL provided by Railway.
3. Test the remote MCP server connection from your client using the generated Railway URL (ensure your client connects using the SSE transport).

## Continuous Integration
Since the project is linked to GitHub, every `git push` to your designated branch will automatically trigger a new build and deployment on Railway.
