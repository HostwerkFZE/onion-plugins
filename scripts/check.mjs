// Every client reads its own manifest, so the same facts are written several
// times: the version, the MCP server's address, the plugin's name. This check
// keeps them in step, and holds each manifest to the limits its directory
// enforces. No dependencies: `node scripts/check.mjs`.
//
// On a tag (GITHUB_REF_TYPE=tag) the tag must be v<version>, so a release never
// publishes a server.json that says something else.

import { existsSync, readFileSync } from 'node:fs'

const MCP_URL = 'https://mcp.onion4.ai/mcp'
const NAME = 'onion'
const problems = []
const fail = (msg) => problems.push(msg)
const json = (path) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (e) {
    fail(`${path}: ${e.message}`)
    return {}
  }
}

const agent = json('plugin.json')
const agentMcp = json('mcp.json')
const antigravityMcp = json('mcp_config.json')
const claude = json('.claude-plugin/plugin.json')
const claudeMarket = json('.claude-plugin/marketplace.json')
const codexMarket = json('.agents/plugins/marketplace.json')
const gemini = json('gemini-extension.json')
const server = json('server.json')

// One version everywhere.
const version = agent.version
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) fail(`plugin.json: version ${version} is not x.y.z`)
const versions = {
  '.claude-plugin/plugin.json': claude.version,
  '.claude-plugin/marketplace.json plugins[onion]': claudeMarket.plugins?.find((p) => p.name === NAME)?.version,
  'gemini-extension.json': gemini.version,
  'server.json': server.version,
}
for (const [where, v] of Object.entries(versions)) if (v !== version) fail(`${where}: version ${v}, plugin.json says ${version}`)
if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== `v${version}`) {
  fail(`tag ${process.env.GITHUB_REF_NAME} does not match version ${version}`)
}

// One name everywhere.
for (const [where, n] of Object.entries({
  'plugin.json': agent.name,
  '.claude-plugin/plugin.json': claude.name,
  'gemini-extension.json': gemini.name,
})) if (n !== NAME) fail(`${where}: name ${n}, want ${NAME}`)
for (const [where, market] of Object.entries({ '.claude-plugin/marketplace.json': claudeMarket, '.agents/plugins/marketplace.json': codexMarket })) {
  if (!market.plugins?.some((p) => p.name === NAME)) fail(`${where}: no plugin named ${NAME}`)
}

// One server everywhere, and only one per manifest (OpenAI connects one).
const urls = {
  'mcp.json': Object.values(agentMcp.mcpServers ?? {}).map((s) => s.url),
  'mcp_config.json': Object.values(antigravityMcp.mcpServers ?? {}).map((s) => s.serverUrl),
  '.claude-plugin/plugin.json': Object.values(claude.mcpServers ?? {}).map((s) => s.url),
  'gemini-extension.json': Object.values(gemini.mcpServers ?? {}).map((s) => s.url),
  'server.json': (server.remotes ?? []).map((r) => r.url),
}
for (const [where, list] of Object.entries(urls)) {
  if (list.length !== 1 || list[0] !== MCP_URL) fail(`${where}: MCP servers ${JSON.stringify(list)}, want exactly ${MCP_URL}`)
}
// The portable manifest carries no key: the Agent Plugins spec has no secret
// mechanism, and a header there would be sent as written.
for (const s of Object.values(agentMcp.mcpServers ?? {})) if (s.headers) fail('mcp.json: headers must stay empty')

// Claude Code: the key is optional, so an empty one must leave the anonymous tier working.
const key = claude.userConfig?.api_key
if (!key || key.required !== false || key.sensitive !== true) fail('.claude-plugin/plugin.json: userConfig.api_key must be optional and sensitive')

// MCP Registry limits.
if (!server.name?.startsWith('io.github.HostwerkFZE/')) fail(`server.json: name ${server.name} is outside io.github.HostwerkFZE/ (GitHub OIDC grants the owner's exact spelling)`)
if ((server.description ?? '').length > 100) fail(`server.json: description is ${server.description.length} characters, the registry allows 100`)

// OpenAI listing limits.
const ui = agent.extensions?.['com.openai']?.interface ?? {}
for (const [field, max] of [['displayName', 30], ['shortDescription', 30], ['longDescription', 4000], ['developerName', 80]]) {
  if (!ui[field]) fail(`plugin.json: extensions.com.openai.interface.${field} is missing`)
  else if (ui[field].length > max) fail(`plugin.json: interface.${field} is ${ui[field].length} characters, at most ${max}`)
}

// Icons: square PNG, at least 48 px, present where the manifests point.
for (const rel of [ui.logo, ui.composerIcon]) {
  const path = (rel ?? '').replace(/^\.\//, '')
  if (!path || !existsSync(path)) {
    fail(`plugin.json: icon ${rel} is missing`)
    continue
  }
  const b = readFileSync(path)
  const png = b.subarray(1, 4).toString() === 'PNG'
  const w = b.readUInt32BE(16)
  const h = b.readUInt32BE(20)
  if (!png || w !== h || w < 48) fail(`${path}: want a square PNG of at least 48 px, got ${png ? `${w}x${h}` : 'not a PNG'}`)
}

// The skill: Agent Skills frontmatter with a name and a description.
const skill = readFileSync('skills/onion/SKILL.md', 'utf8')
const front = /^---\n([\s\S]*?)\n---\n/.exec(skill.replace(/\r\n/g, '\n'))?.[1] ?? ''
const field = (k) => new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(front)?.[1]?.trim()
if (field('name') !== NAME) fail(`skills/onion/SKILL.md: name ${field('name')}, want ${NAME}`)
const description = field('description') ?? ''
if (!description || description.length > 1024) fail(`skills/onion/SKILL.md: description must be 1-1024 characters, is ${description.length}`)

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'))
  process.exit(1)
}
console.log(`✓ onion ${version}: ${Object.keys(urls).length} manifests point at ${MCP_URL}`)
