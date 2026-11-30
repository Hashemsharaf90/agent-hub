# Agent Hub — Documento de requisitos del producto (PRD)

> Estado: **borrador para aprobación** · Versión 0.1 · 2026-11-30
> Documentos relacionados: [ARCHITECTURE.md](ARCHITECTURE.md) · [INTERFACES.md](INTERFACES.md) · [PLAN.md](PLAN.md) · [research/](research/)

## 1. Problema

Quien trabaja con varios harnesses de agentes de IA (Claude Code, Codex, OpenCode, Gemini CLI…) tiene que instalar, actualizar y configurar las mismas capacidades (skills y servidores MCP) en cada uno, con formatos, rutas y convenciones distintas:

| | Claude Code | Codex |
|---|---|---|
| Skills de usuario | `~/.claude/skills/<name>/SKILL.md` | `~/.agents/skills/<name>/SKILL.md` |
| Desactivar una skill | `skillOverrides` en `~/.claude/settings.json` (JSON) | `[[skills.config]]` en `~/.codex/config.toml` (TOML) |
| Servidores MCP de usuario | `mcpServers` en `~/.claude.json` (JSON, fichero de estado enorme y vivo) | `[mcp_servers.<id>]` en `~/.codex/config.toml` |
| Desactivar un MCP | No hay flag global: se elimina la entrada (o `/mcp` por proyecto) | `enabled = false` |

Hoy esto exige editar a mano ficheros JSON/TOML con riesgo de romper la configuración, perder comentarios, o filtrar secretos.

## 2. Visión

Una **aplicación local** con interfaz visual que actúa como panel de control único de las capacidades de todos los harnesses del usuario. El usuario piensa en *"quiero esta skill en Claude y en Codex"* o *"este servidor MCP solo en Codex"*, no en rutas ni formatos.

Principios de experiencia:

1. **Nada se escribe sin que el usuario lo vea.** Cada acción genera un *plan de cambios* con diff legible; el usuario confirma.
2. **Todo es reversible.** Antes de escribir se hace una copia de seguridad; restaurar es un clic.
3. **Se respeta lo que ya existe.** Las skills y servidores que el usuario ya tenía se muestran y gestionan sin reescribir ficheros enteros ni perder comentarios.
4. **Los secretos nunca se muestran en claro** por defecto.
5. **Lenguaje de usuario, no de fichero.** "Activado en Codex", no "`enabled = true` en `[mcp_servers.x]`". Los detalles técnicos están disponibles en un segundo nivel para quien los quiera.

## 3. Usuarios objetivo

- **P1 — Desarrollador multi-harness** (principal): usa Claude Code y Codex a diario, instala skills desde GitHub, tiene 3–10 servidores MCP. Quiere coherencia y rapidez.
- **P2 — Usuario no experto en configuración**: usa un único harness, sigue tutoriales para instalar skills/MCP y teme romper algo. Quiere una interfaz guiada y la red de seguridad de los backups.
- **P3 — Autor de skills**: desarrolla skills en un directorio local y quiere probarlas en varios harnesses sin copiar ficheros.

## 4. Alcance del MVP (v0.1)

### 4.1 Funcionalidades incluidas

| ID | Funcionalidad | Prioridad |
|---|---|---|
| F1 | **Detección de harnesses**: detectar Claude Code y Codex (binario en `PATH`, versión, directorio de configuración, respetando `CLAUDE_CONFIG_DIR` y `CODEX_HOME`). | P0 |
| F2 | **Catálogo unificado de skills**: lista única con todas las skills (gestionadas por Agent Hub y existentes/externas), su descripción, origen y estado por harness (*no instalada / activada / desactivada*). Búsqueda y filtros. | P0 |
| F3 | **Instalación desde directorio local**: elegir carpeta, descubrir `SKILL.md`, validar, previsualizar, elegir harnesses, instalar. | P0 |
| F4 | **Instalación desde GitHub**: `owner/repo`, URL o URL a subcarpeta; descubrir skills del repositorio, seleccionar cuáles, registrar el commit. | P0 |
| F5 | **Activar/desactivar una skill por harness** sin borrarla (mecanismos nativos). | P0 |
| F6 | **Desinstalar** una skill gestionada (de un harness o de todos). | P0 |
| F7 | **Actualizar** skills instaladas desde GitHub (detectar si hay versión nueva y aplicarla). | P1 |
| F8 | **Gestión básica de MCP**: listar servidores existentes de ambos harnesses, crear/editar/eliminar servidores (stdio y HTTP), elegir en qué harnesses está activo cada uno. | P0 |
| F9 | **Importar** servidores MCP existentes al registro central (unificar el mismo servidor definido en ambos harnesses). | P1 |
| F10 | **Revisión de cambios**: todo cambio se presenta como plan con diff por fichero (secretos enmascarados) antes de aplicarse. | P0 |
| F11 | **Copias de seguridad y restauración**: snapshot automático antes de cada aplicación; listado y restauración. | P0 (snapshot) / P1 (UI de restauración) |
| F12 | **Panel de control visual**: dashboard con estado de harnesses y contadores; navegación Skills / MCP / Cambios y backups. | P0 |
| F13 | **Modo sandbox**: arrancar con `--home <dir>` para operar sobre un HOME simulado (desarrollo, pruebas, demos). | P0 |

### 4.2 Fuera del alcance del MVP (extensiones)

- Otros harnesses (OpenCode, Gemini CLI, Cursor…). La arquitectura debe permitirlos sin tocar el núcleo.
- Ámbito de proyecto (`.mcp.json`, `.claude/skills`, `.agents/skills` de repo, `.codex/config.toml` de proyecto). El MVP solo gestiona el **ámbito de usuario**.
- Plugins y marketplaces de Claude Code/Codex.
- Instrucciones globales (`CLAUDE.md`/`AGENTS.md`), reglas, subagentes, comandos y hooks.
- Almacenamiento de secretos en el llavero del sistema operativo.
- Arrancar o comprobar la salud de servidores MCP (implica ejecutar comandos arbitrarios).
- Explorador/marketplace de skills (p. ej. skills.sh).
- Sincronización entre máquinas, perfiles firmados.
- Empaquetado como app de escritorio (Electron/Tauri). El MVP es una app web local lanzada desde la terminal.
- Soporte de Windows (el MVP se valida en macOS y Linux; Windows queda como objetivo posterior por la gestión de symlinks).
- Detección de cambios externos en tiempo real (watch); en el MVP se refresca bajo demanda.

## 5. Historias de usuario principales y criterios de aceptación

**H1 — Ver mi estado actual.** Como P1, al abrir Agent Hub veo qué harnesses están instalados y cuántas skills y servidores MCP tiene cada uno.
- Dado un HOME con Claude Code y Codex configurados, el dashboard muestra ambos con versión y contadores correctos.
- Si un harness no está instalado, se muestra como "No detectado" con un enlace a su documentación, sin errores.

**H2 — Instalar una skill de GitHub en ambos harnesses.** Como P1, pego `owner/repo`, elijo dos skills del repo, marco Claude y Codex, reviso el diff y confirmo.
- Tras confirmar, las skills aparecen como *activadas* en ambos harnesses en el catálogo.
- Se ha creado un backup previo.
- Una skill con el mismo nombre ya existente no se sobrescribe: se muestra un conflicto.

**H3 — Desactivar una skill solo en Codex.** Como P1, en la matriz del catálogo apago el interruptor de Codex de una skill.
- Se presenta un plan que solo modifica `~/.codex/config.toml` añadiendo una entrada `[[skills.config]]` con `enabled = false`, preservando el resto del fichero y sus comentarios.
- Volver a activarla elimina esa entrada (el fichero queda como estaba).

**H4 — Añadir un servidor MCP para ambos harnesses.** Como P2, relleno un formulario (nombre, comando, argumentos, variables de entorno), marco los harnesses y confirmo.
- Las variables marcadas como secretas no aparecen en claro ni en el diff ni en la UI tras guardarse.
- Se recomienda la opción "leer de variable de entorno" frente a pegar el valor.

**H5 — Deshacer un cambio.** Como P2, en "Cambios y backups" elijo el backup anterior a un cambio y lo restauro tras revisar el diff.

**H6 — Probar una skill en desarrollo.** Como P3, instalo desde un directorio local; los cambios que haga en ese directorio se reflejan (modo enlace) o, si elijo copia, puedo "actualizar desde origen".

## 6. Requisitos no funcionales

- **Seguridad**: servidor ligado solo a `127.0.0.1`; token de sesión aleatorio; comprobación de `Host`/`Origin`. Agent Hub nunca ejecuta skills ni servidores MCP. Secretos enmascarados en API, diffs y logs. Backups con permisos `0600`/`0700`.
- **Preservación**: las ediciones de JSON/TOML son quirúrgicas (no se reserializa el fichero entero); claves desconocidas, orden, indentación y comentarios TOML se conservan. Agent Hub nunca toca ficheros de credenciales (`~/.codex/auth.json`, `~/.claude/.credentials.json`), historiales ni sesiones.
- **Seguridad ante concurrencia**: si un fichero cambió entre la previsualización y la aplicación, la aplicación se aborta y se re-planifica.
- **Rendimiento**: catálogo de ~200 skills en < 1 s en local.
- **Accesibilidad**: navegación por teclado, contraste AA, etiquetas ARIA en interruptores de la matriz.
- **Idioma**: interfaz en español e inglés preparada (cadenas externalizadas); el MVP puede publicarse solo en uno.
- **Portabilidad**: Node.js ≥ 22, macOS y Linux.

## 7. Métricas de éxito del MVP

- Un usuario nuevo instala una skill de GitHub en dos harnesses en < 2 minutos sin editar ficheros.
- 0 pérdidas de configuración en los tests de preservación (comentarios, claves desconocidas) y en el E2E.
- Los harnesses reales cargan correctamente lo que escribe Agent Hub (verificación de humo con `claude mcp list` y `codex mcp list` en sandbox).

## 8. Preguntas abiertas (para decisión del responsable de producto)

1. **Licencia del proyecto** (MIT propuesta). Afecta a si podemos portar código de Canonfig (MIT) y de `vercel-labs/skills` (MIT) con atribución.
2. **Visibilidad del repositorio**: se crea privado por defecto; ¿se abre a la comunidad?
3. **Idioma por defecto de la UI** (propuesta: inglés por alcance de comunidad, con español disponible).
4. ¿Debe el MVP mostrar y gestionar skills de `~/.codex/skills` (ubicación heredada presente en instalaciones existentes) o solo leerlas? (Propuesta: solo lectura + aviso.)
