# Rabit MCP for ChatGPT

The ChatGPT draft packages Rabit's remote MCP connection, the Rabit logo, both learning skills, and eight review scenarios. The public documentation workflows use `search_docs`, `get_article`, and `list_subjects`. The MCP manifest declares mixed authentication because the same server also exposes Rabit account tools protected by OAuth.

## Build the upload ZIP

Run `pwsh -File plugins/rabit-chatgpt/package.ps1` from the repository root. The result is `artifacts/rabit-chatgpt-plugin.zip`. The packaging script copies the icon and skills from the Rabit plugin so both listings use the same source files.

## Draft and review

1. In the [OpenAI Plugins dashboard](https://platform.openai.com/plugins), select the organization and project that will own Rabit and choose a verified developer identity. Upload the ZIP to create the draft.
2. In **MCPs**, open the connection for `https://rabit-mcp.vercel.app/mcp`. OpenAI shows the domain challenge token during setup. Set the exact token as `MCP_OPENAI_APPS_CHALLENGE_TOKEN` in the **rabit-mcp** Vercel project, then deploy the MCP server with the challenge handler. Verify that `https://rabit-mcp.vercel.app/.well-known/openai-apps-challenge` responds with the token alone and that `/mcp` still answers.
3. Add Rabit's approved public HTTPS privacy-policy and terms-of-service links under `extensions.com.openai.interface` using `privacyPolicyURL` and `termsOfServiceURL`. Publish those pages before adding the links. The draft uses the Rabit website and GitHub Issues for the website and support fields.
4. Complete the OpenAI tool scan. Test the bundled scenarios in ChatGPT. Confirm that public docs work while signed out of Rabit and that any account operation requires Rabit's normal authorization. Verify the UserInfo response for a Rabit test account through the ChatGPT connection. If review covers signed-in tools, enter the reviewer account details in the dashboard's review form.
5. Record a walkthrough showing the starter prompts, article retrieval, a worked example, and the negative cases. Add its reviewer-accessible URL to `extensions.com.openai.review.demo_recording_url` or enter it in the dashboard. Rebuild the ZIP and upload updated metadata before submitting for review.

The [OpenAI submission guide](https://developers.openai.com/plugins/deploy/submission) covers domain verification, review, and publication.
