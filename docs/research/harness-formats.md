# Formatos de configuración de los harnesses (ámbito de usuario)

> Investigado el 2026-11-30 contra la documentación oficial y contra una instalación real (Claude Code **2.1.332**, Codex CLI **0.166.0**, macOS).
> Leyenda de confianza: **[V]** verificado (texto literal de la documentación o comprobado en una instalación real) · **[R]** resumen de la documentación, pendiente de verificar · **[?]** no documentado o ambiguo.
> Cualquier afirmación [R]/[?] que use un adaptador **debe** verificarse en la issue de verificación con harnesses reales (ver [PLAN.md](../PLAN.md)) y la tabla debe actualizarse.

Fuentes:
- Claude Code: https://code.claude.com/docs/en/skills · https://code.claude.com/docs/en/mcp · https://code.claude.com/docs/en/settings · https://code.claude.com/docs/en/plugins
- Codex: https://developers.openai.com/codex/skills · https://developers.openai.com/codex/mcp · https://developers.openai.com/codex/config-reference (redirigen a `learn.chatgpt.com/docs/...`) · https://github.com/openai/codex/blob/main/docs/config.md

---

## 1. Claude Code

### 1.1 Raíz de configuración
- `~/.claude/` por defecto; la variable `CLAUDE_CONFIG_DIR` la reubica **[V]** ("stores your settings, session history, and plugins there").
- `~/.claude.json` es un fichero distinto, que Claude Code reescribe constantemente (estado de cuenta, proyectos, cachés, MCP de usuario) **[V]**. Si se reubica con `CLAUDE_CONFIG_DIR` (→ `$CLAUDE_CONFIG_DIR/.claude.json`) **[?]**: Canonfig asume que sí; hay que verificarlo.
- Nunca tocar: `.credentials.json`, `projects/`, `sessions/`, `history.jsonl`, `file-history/`, `cache/`, `plugins/`.

### 1.2 Skills
- Ubicación personal: `~/.claude/skills/<skill-name>/SKILL.md` **[V]**. Otros ámbitos (fuera del MVP): proyecto `.claude/skills/`, empresa (directorio gestionado), plugins `<plugin>/skills/` (con espacio de nombres `plugin:skill`).
- `~/.claude/skills/synced/` está **reservado** (sincronizado desde claude.ai): no escribir allí **[V]**.
- Precedencia ante nombres iguales: empresa > personal > proyecto **[V]**.
- **Symlinks soportados**: una entrada `<skill-name>` puede ser un enlace simbólico a un directorio **[V]**. Confirmado en la instalación real (skills enlazadas a `~/.oleafly/skills/...`).
- Frontmatter (claves desconocidas se ignoran) **[R]**: `name` (por defecto el nombre del directorio), `description`, `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context`, `agent`, `background`, `hooks`, `paths`, `shell`, `metadata`, `license`, `compatibility`.
- Restricciones **[R]**: nombres sin caracteres de control ni `<`/`>`; nombres reservados `synced`, `anthropic-skills`; `description` + `when_to_use` truncados a 1536 caracteres en el listado; recomendado < 500 líneas.
- **Desactivar sin borrar** **[R]** — mecanismo elegido para el MVP:
  ```jsonc
  // ~/.claude/settings.json
  { "skillOverrides": { "deploy": "off" } }   // valores: "on" | "name-only" | "user-invocable-only" | "off"
  ```
  No afecta a skills de plugins. Alternativas documentadas: reglas de permiso `Skill(name)` en `deny`, o frontmatter `disable-model-invocation`.

### 1.3 Servidores MCP
- Ámbitos **[V]**: `local` (por defecto) → `~/.claude.json` → `projects["<ruta>"].mcpServers`; `project` → `.mcp.json`; `user` → `~/.claude.json` → `mcpServers` de primer nivel (confirmado en la instalación real: la clave existe en el nivel superior).
- **El MVP solo gestiona el ámbito `user`** (`mcpServers` de primer nivel de `~/.claude.json`).
- Esquema de entrada **[V/R]**:
  ```jsonc
  // stdio (sin "type" se interpreta como stdio)
  { "type": "stdio", "command": "npx", "args": ["-y", "pkg"], "env": { "KEY": "${KEY}" } }
  // HTTP ("streamable-http" es alias); "sse" está obsoleto; "ws" existe
  { "type": "http", "url": "https://…", "headers": { "Authorization": "Bearer ${TOKEN}" } }
  ```
  Campos adicionales **[R]**: `timeout` (ms), `headersHelper`, `alwaysLoad`, `oauth: { clientId, callbackPort, authServerMetadataUrl, scopes }`. El *client secret* de OAuth no se guarda en el fichero.
- Expansión de variables **[V]**: `${VAR}` y `${VAR:-default}` en `command`, `args`, `env`, `url`, `headers`.
- **Desactivar sin borrar**: no existe un flag `enabled` en ámbito `user`. `/mcp` escribe `disabledMcpServers` **por proyecto** en `~/.claude.json` **[R]**. → **Decisión MVP**: "desactivar en Claude Code" = retirar la entrada de `mcpServers`; Agent Hub conserva la definición canónica para reactivarla.
- CLI **[V]** (`claude mcp --help`): `add`, `add-json`, `add-from-claude-desktop`, `get`, `list`, `remove`, `login`, `logout`, `reset-project-choices`. Útil para verificación de humo, **no** para escribir (escribimos directamente para poder previsualizar el diff).

### 1.4 Settings
- `~/.claude/settings.json` (usuario), `.claude/settings.json` y `.claude/settings.local.json` (proyecto), gestionado (`managed-settings.json`) **[V]**. JSON estricto (sin comentarios). Las claves array se fusionan entre ficheros.

---

## 2. Codex

### 2.1 Raíz de configuración
- `CODEX_HOME`, por defecto `~/.codex`; "must already exist" si se define **[V]**. Contiene config, auth, logs, sesiones y skills.
- Config de usuario `~/.codex/config.toml`; sistema `/etc/codex/config.toml`; proyecto `.codex/config.toml` (solo en proyectos *trusted*) **[V/R]**.
- Perfiles: ficheros `$CODEX_HOME/<name>.config.toml`; desde 0.134 `[profiles.<name>]` ya no se admite **[R]**. Fuera del MVP.
- No hay JSON Schema publicado para `config.toml` **[?]** → validamos nosotros.
- Nunca tocar: `auth.json`, `history.jsonl`, `log/`, `sessions/`, `*.sqlite*`, `rules/`, `memories*`.
- La instalación real contiene muchas tablas `[projects."<ruta>"]`, `[plugins."…"]`, `[marketplaces.…]`: el editor TOML debe preservarlas byte a byte.

### 2.2 Skills
- Ubicaciones documentadas **[R]**: usuario `$HOME/.agents/skills`; repo `.agents/skills` (desde cwd hasta la raíz); admin `/etc/codex/skills`; sistema (incluidas en Codex).
- `$CODEX_HOME/skills` solo se menciona indirectamente **[?]**. La instalación real tiene `~/.codex/skills/` con 39 entradas (incluido `.system/`) **y** `~/.agents/skills/` con 58. → **Decisión MVP**: escribir en `~/.agents/skills`; leer también `~/.codex/skills` como ubicación heredada (solo lectura, con aviso).
- ⚠️ `~/.agents/skills` es un directorio **compartido** con otros agentes "universales" (convención de `vercel-labs/skills`). Instalar ahí afecta a cualquier harness que lo lea.
- Symlinks soportados (Codex sigue el destino) **[R]**.
- Frontmatter: `name` y `description` obligatorios **[R]**. Metadatos opcionales en `agents/openai.yaml` (`interface.display_name`, `short_description`, `icon_small`, `icon_large`, `brand_color`, `default_prompt`, `policy.allow_implicit_invocation`, `dependencies.tools[]`) **[R]**.
- **Desactivar sin borrar** **[R]** — mecanismo elegido para el MVP:
  ```toml
  [[skills.config]]
  path = "/Users/me/.agents/skills/deploy/SKILL.md"   # ruta absoluta al SKILL.md…
  enabled = false
  # …o bien: name = "deploy"  (afecta a todas las skills con ese nombre). Gana la última entrada que coincida.
  ```
  Hace falta reiniciar Codex. Preferimos `path` (preciso) frente a `name`.

### 2.3 Servidores MCP
- Tabla `[mcp_servers.<id>]` en `config.toml` **[V]** (confirmado en la instalación real, incluida la subtabla `[mcp_servers.<id>.env]`).
- stdio **[R]**: `command` (obligatorio), `args`, `env` (mapa), `env_vars` (lista de nombres de variables a reenviar, o `{ name, source = "local"|"remote" }`), `cwd`.
- HTTP *streamable* **[R]**: `url` (obligatorio), `bearer_token_env_var`, `http_headers`, `env_http_headers` (cabecera → nombre de variable), `http_headers_helper`, `auth`.
- Comunes **[R]**: **`enabled`** (desactivar sin borrar), `required`, `startup_timeout_sec` (10), `tool_timeout_sec` (60), `enabled_tools`, `disabled_tools`, y claves avanzadas (`default_tools_approval_mode`, `tools.<tool>.*`, OAuth `scopes`, `oauth.*`…).
- No hay restricciones de nombre documentadas **[?]** → usamos `^[A-Za-z0-9_-]+$` para nombres nuevos y aceptamos cualquier clave existente (citada si hace falta).
- Sin `sse`: Canonfig traduce `sse` a HTTP; nosotros lo marcamos como no soportado en Codex.
- CLI **[V]** (`codex mcp --help`): `list`, `get`, `add`, `remove`, `login`, `logout`. Útil para verificación de humo.

---

## 3. Traducción canónica ↔ nativa (MCP)

| Canónico (`McpServer`) | Claude Code (`~/.claude.json`) | Codex (`config.toml`) |
|---|---|---|
| `transport.type = "stdio"` | `type: "stdio"` | (implícito por `command`) |
| `command`, `args`, `cwd` | `command`, `args`, *(cwd no soportado → diagnóstico)* | `command`, `args`, `cwd` |
| `env[K] = "literal"` | `env.K = "literal"` | `env.K = "literal"` |
| `env[K] = { fromEnv: K }` (mismo nombre) | `env.K = "${K}"` | `env_vars = ["K"]` |
| `env[K] = { fromEnv: OTRO }` | `env.K = "${OTRO}"` | *(no expresable)* → diagnóstico; se ofrece literal o renombrar |
| `transport.type = "http"`, `url` | `type: "http"`, `url` | `url` |
| `headers[H] = "literal"` | `headers.H` | `http_headers.H` |
| `headers[H] = { fromEnv: V }` | `headers.H = "${V}"` | `env_http_headers.H = "V"` |
| `headers.Authorization = Bearer {fromEnv: V}` | `headers.Authorization = "Bearer ${V}"` | `bearer_token_env_var = "V"` |
| activado / desactivado | presente / ausente | `enabled = true/false` |
| campos nativos no modelados | preservados tal cual en la entrada | preservados tal cual en la tabla |

Regla: **los campos nativos que el modelo canónico no conoce se preservan** al editar una entrada existente (merge, no reemplazo), y se muestran como "opciones avanzadas de <harness>".
