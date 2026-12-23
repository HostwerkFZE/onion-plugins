# Onion plugins for AI assistants

[Onion](https://onion4.ai) extracts structured data from public web pages,
including pages that defend themselves against bots. You give a URL and say in
plain language what you need, such as prices, listings, specs, contacts or a
table, and the data comes back structured.

This repository packages Onion for AI assistants. Every package contains the
same two things:

- **The Onion MCP server** at `https://mcp.onion4.ai/mcp` (Streamable HTTP),
  with the tools `extract`, `extract_and_wait`, `extract_result`,
  `extract_progress`, `extract_status`, `feedback` and `whoami`.
- **The `onion` skill** ([skills/onion/SKILL.md](skills/onion/SKILL.md)). It
  tells the assistant when to reach for Onion, which call to make, and how to
  read outcomes such as "no data on the page" or "the site refused the
  crawler".

## Install

| Assistant | How |
|---|---|
| **Claude Code** | `claude plugin marketplace add HostwerkFZE/onion-plugins`<br>`claude plugin install onion@onion-plugins` |
| **Codex** (CLI and app) | `codex plugin marketplace add HostwerkFZE/onion-plugins`<br>`codex plugin add onion@onion-plugins` |
| **VS Code / GitHub Copilot** | Enable `chat.plugins.enabled`, run **Chat: Install Plugin from Source** and enter `https://github.com/HostwerkFZE/onion-plugins` |
| **Cursor** | From the Cursor Marketplace, or copy this repository to `~/.cursor/plugins/local/onion` and reload the window |
| **Antigravity CLI** | `agy plugin install https://github.com/HostwerkFZE/onion-plugins` |
| **Qwen Code** | `qwen extensions install HostwerkFZE/onion-plugins` |
| **Gemini CLI** | `gemini extensions install https://github.com/HostwerkFZE/onion-plugins` |
| **DeepSeek Harness** | **Plugins** → switch on **Connectors** (Experimental plugins) → **+ → Add MCP server**: URL `https://mcp.onion4.ai/mcp`, **Authentication** **Bearer token** with your key, or **None** |
| **Any MCP client** | Server `https://mcp.onion4.ai/mcp`, or `io.github.HostwerkFZE/onion` in the [MCP Registry](https://registry.modelcontextprotocol.io) |

## Plans and API keys

Without a key, Onion runs on the free anonymous tier. This is a supported way
to use it, with smaller limits. With a key, requests run on your account's
plan. Ask the assistant to call `whoami` to see which tier a session is on.

- **Claude Code** asks for the key as an optional, masked setting. To set or
  change it, run `/plugin configure onion@onion-plugins`. Leave it empty to use
  the anonymous tier.
- **Other assistants.** The packages here connect without a key, because the
  portable plugin format has no place for a secret. To use your plan, add the
  server with your key as shown on the
  [Connect page](https://user.onion4.ai/connect) of your account. Keys are
  created on the [API keys](https://user.onion4.ai/key) page.

## What is where

| File | Read by |
|---|---|
| `plugin.json`, `mcp.json`, `skills/` | [Agent Plugins](https://agent-plugins.org) clients: Codex and ChatGPT, Cursor, VS Code / GitHub Copilot, Kiro, Qwen Code, Antigravity |
| `mcp_config.json` | Antigravity (its MCP file name) |
| `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | Claude Code |
| `.agents/plugins/marketplace.json` | Codex (repository marketplace) |
| `gemini-extension.json` | Gemini CLI |
| `server.json` | The official MCP Registry |
| `assets/` | Plugin icons |

The same version, name and server address appear in several of these files.
`node scripts/check.mjs` keeps them in step and checks each directory's limits.
CI also runs it, together with Claude Code's, Gemini CLI's and the MCP
Registry's own validators.

## Releasing

1. Raise `version` in every manifest. `scripts/check.mjs` fails until they all
   match.
2. Merge, then tag the commit `v<version>` and push the tag.
3. The `publish` workflow publishes `server.json` to the MCP Registry through
   GitHub OIDC. Clients that installed from this repository pick up the new
   version on their next update.

## Support

- Documentation: https://docs.onion4.ai/
- Support: https://onion4.ai/support
- Privacy: https://onion4.ai/privacy
- Terms: https://onion4.ai/terms

## License

[MIT](LICENSE)
