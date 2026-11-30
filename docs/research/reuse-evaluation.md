# Evaluación de reutilización: Canonfig, `vercel-labs/skills` y librerías

> Investigado el 2026-11-30. Decisión resumida en [ARCHITECTURE.md §9 (ADR-004)](../ARCHITECTURE.md#9-decisiones-de-arquitectura-adr).

## 1. Canonfig (`Microck/canonfig`)

**Qué es.** "One-way sync for AI agent configuration": el usuario escribe su configuración una vez en `~/.canonfig/` (instrucciones, reglas, skills, agentes, comandos, hooks, MCP, settings) y la herramienta la *proyecta* a los ficheros nativos de 16 harnesses. Licencia **MIT**, TypeScript ESM, Node `^24.15 || >=26`, construido sobre **Effect 4.0.0-rc** (pre-release). Distribuido como CLI npm `@microck/canonfig` (v7.10.1) con una UI web servida en `127.0.0.1`. ~8 estrellas, 610 commits, un único mantenedor, último commit 2026-11-29.

**Modelo canónico.** `~/.canonfig/canonfig.jsonc` (claves `version`, `profile`, `harnesses[]`, `mcp{}`, `hooks[]`, `settings{}`, `credentials`…; claves desconocidas = error) + `skills/<name>/SKILL.md`, `rules/`, `agents/`, `commands/`, `local/` (no publicado), `.backups/`, `state.sqlite`. MCP: `transport` (`stdio|streamable-http|sse`), `command`, `args`, `env`, `cwd`, `url`, `headers`, `enabled`, `harnesses[]`, `timeoutMs`, `enabledTools`, `disabledTools`. Secretos como `{ "fromEnv": NAME }` o `{ "fromSecret": name }` (llavero del SO); los literales con aspecto de credencial bloquean la publicación.

**Adaptadores.** `src/projection/harness.ts`: `HarnessAdapter = { descriptor, layout(context, model) → { root, surfaces[], neverTouch[], sharedSkills, skillSources[] }, project(model, layout, runtime) → { contents[], diagnostics[] } }`. Los adaptadores son **puros**; el motor (`sync.ts`) observa, planifica, hace snapshots y escribe. Claude Code: escribe `skills/` (directorio propio), sólo la clave `hooks`+settings declarados de `settings.json`, sólo `mcpServers` de `.claude.json`. Codex: skills a `~/.agents/skills` compartido; sólo la clave `mcp_servers` de `config.toml`, serializada con `smol-toml`.

**Seguridad y preservación.** Merge de claves propias en ficheros compartidos; listas `neverTouch`; snapshot antes de la primera escritura con retención; `sync --plan` → `sync --apply` con *digest* del plan; escrituras con journal recuperable.

**Valoración para Agent Hub.**

| Opción | Veredicto | Motivo |
|---|---|---|
| Usarlo como dependencia | ❌ | No expone API de librería (sin `main`/`exports`, `dist` minificado); exige Node ≥ 24.15; Effect rc; su modelo es *desired-state* completo ("takeover": reemplaza superficies enteras), opuesto a nuestra UX de cambios incrementales sobre lo existente. |
| Envolver su CLI | ❌ | Mismo problema de modelo; añadiría una dependencia de runtime frágil para el usuario. |
| **Portar ideas** | ✅ | Contrato de adaptador puro + motor que escribe; `neverTouch`; plan → apply con *digest*/hash de precondición; snapshots con retención; diagnósticos por campo no expresable; secretos como referencias (`fromEnv`); mapeo MCP Codex (`env_vars`, `env_http_headers`). |
| Portar código puntual | ⚠️ opcional | MIT permite copiar con aviso de copyright (p. ej. tabla de mapeo MCP de `adapters/codex.ts`, validación de frontmatter). Solo si la licencia de Agent Hub es compatible y se conserva la atribución en `THIRD_PARTY_NOTICES.md`. |

Debilidades observadas a evitar: reserializar `config.toml` completo (pierde comentarios); semántica de "takeover" que puede borrar skills existentes del usuario.

## 2. `vercel-labs/skills` (`npx skills`)

**Qué es.** CLI y librería MIT para instalar skills desde GitHub en múltiples agentes. **Ya está en uso en la máquina de referencia** (`~/.agents/.skill-lock.json`, versión de lock 3).

- Comandos: `add <source>` (`-g`, `-a <agents>`, `-s <skills>`, `-y`, `--copy`, `--json`…), `list --json`, `remove`, `update`, `check`, `find`.
- Descubrimiento en un repo: `SKILL.md` raíz + contenedores `skills/`, `skills/.curated/`, `skills/.experimental/`, `skills/.system/`, `.claude/skills/`, `.agents/skills/` hasta 3 niveles; manifiestos `.claude-plugin/marketplace.json`/`plugin.json`; `skills.sh.json`.
- Instalación: copia canónica en `~/.agents/skills/<name>` y **symlink relativo** desde los directorios de agentes no universales (Claude Code: `~/.claude/skills/`). Codex es "universal": lee `~/.agents/skills` directamente.
- Lock (`$XDG_STATE_HOME/skills/.skill-lock.json` o `~/.agents/.skill-lock.json`): `{ version: 3, skills: { [name]: { source, sourceType, sourceUrl, ref?, commit?, skillPath?, skillFolderHash, installedAt, updatedAt, installMode? } }, dismissed?, lastSelectedAgents? }`. `skillFolderHash` = SHA del *tree* de Git de la carpeta de la skill (detección de actualizaciones vía GitHub Trees API).
- Librería Node: `import { detectAgents, installSkills, resolveSource, listSkills, removeSkills } from 'skills'` (ESM, Node ≥ 22.20). Telemetría activada por defecto (`DISABLE_TELEMETRY=1`).

**Valoración.**

| Opción | Veredicto | Motivo |
|---|---|---|
| **Leer su lock** | ✅ MVP | Mostrar origen y estado de actualización de skills instaladas con `npx skills` en el catálogo, sin tocarlas. Solo lectura. |
| **Reglas de descubrimiento compatibles** | ✅ MVP | Nuestra fuente GitHub/local descubre skills con las mismas reglas → un repo que funciona con `npx skills` funciona en Agent Hub. |
| **Detección de actualizaciones por tree SHA** | ✅ MVP (P1) | Mismo algoritmo: barato (1 llamada a la API) y compatible. |
| Usarla como librería para instalar | ⚠️ spike opcional | Ahorra código de clonado/descubrimiento, pero impone su layout (`~/.agents/skills` + symlinks propios), su lock y su telemetría; API joven. Se evalúa en una issue *spike* separada; el MVP no depende de ella. |
| Escribir su lock | ❌ | Formato con versión, file-lock y semántica propia; riesgo de corromper el estado de otra herramienta. |

## 3. Librerías candidatas

| Necesidad | Candidata | Nota |
|---|---|---|
| Editar JSON preservando formato | `jsonc-parser` (Microsoft, MIT) — `modify()` + `applyEdits()` | Ediciones quirúrgicas sobre el texto; usado también por Canonfig. **Elegida.** |
| Editar TOML preservando comentarios | `@decimalturn/toml-patch` (fork mantenido de `toml-patch`) vs. *splicing* propio de tablas con un parser con posiciones | **Riesgo técnico #1** → issue *spike*. `smol-toml` sirve para **leer/validar**, no para reescribir (pierde comentarios). |
| Frontmatter YAML | `yaml` (eemeli) | Estable, preserva tipos. |
| Validación / contratos | `zod` | Esquemas compartidos navegador/servidor. |
| Servidor HTTP | `hono` + `@hono/node-server` | Ligero, tipado, test con `app.request()` sin red. |
| Diff | `diff` (jsdiff) | Diff unificado para la vista de cambios. |
| UI | React 19, Vite, TanStack Query, React Router, Tailwind CSS v4, Radix UI primitives | — |
| Tests | Vitest, Testing Library, MSW, Playwright | — |
