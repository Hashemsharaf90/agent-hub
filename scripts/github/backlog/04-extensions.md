===ISSUE 45
title: feat(adapter-opencode): Adaptador para OpenCode
labels: type:extension, area:adapters, priority:P2, complexity:M
milestone: Extensiones
deps: 6, 42
---
## Objetivo
Añadir soporte de OpenCode (skills y MCP) como nuevo paquete adaptador.

## Contexto
`docs/INTERFACES.md §6` (cómo se añade un harness). Fuera del MVP según PRD §4.2.

## Alcance
1. Investigar y documentar en `docs/research/harness-formats.md` los formatos actuales de OpenCode (documentación oficial + verificación con el binario real).
2. `packages/adapter-opencode` implementando `HarnessAdapter`, con fixtures en `testkit` y la suite de contrato.
3. Registro en `apps/server/src/adapters.ts`.

## Fuera de alcance
Funciones específicas de OpenCode sin equivalente en el modelo canónico (abrir issue aparte).

## Dependencias
Depende de: #6, #42.

## Interfaces y archivos relevantes
`packages/adapter-opencode/**`, `packages/testkit/src/fixtures/opencode*`, una línea en `apps/server/src/adapters.ts`, `docs/research/harness-formats.md`.

## Requisitos de implementación
Mismas reglas que los adaptadores del MVP (planificador puro, preservación, `neverTouch`).

## Criterios de aceptación
- [ ] Pasa `runAdapterContractSuite`.
- [ ] La UI muestra la nueva columna sin cambios de código en `apps/web`.

## Requisitos de testing
Contrato + golden + smoke opcional.

===ISSUE 46
title: feat(adapter-gemini-cli): Adaptador para Gemini CLI
labels: type:extension, area:adapters, priority:P2, complexity:M
milestone: Extensiones
deps: 6, 42
---
## Objetivo
Añadir soporte de Gemini CLI (skills/extensiones y MCP) como nuevo paquete adaptador.

## Contexto
`docs/INTERFACES.md §6`. Fuera del MVP.

## Alcance
1. Investigar formatos actuales de Gemini CLI (`settings.json`, `mcpServers`, extensiones/skills) con documentación oficial y binario real; documentar.
2. `packages/adapter-gemini-cli` + fixtures + suite de contrato.
3. Registro del adaptador.

## Fuera de alcance
Extensiones de Gemini que no encajen en el modelo de skills (issue aparte).

## Dependencias
Depende de: #6, #42.

## Interfaces y archivos relevantes
`packages/adapter-gemini-cli/**`, fixtures en `testkit`, una línea en `apps/server/src/adapters.ts`, `docs/research/harness-formats.md`.

## Requisitos de implementación
Igual que #45.

## Criterios de aceptación
- [ ] Pasa `runAdapterContractSuite`.

## Requisitos de testing
Contrato + golden.

===ISSUE 47
title: feat: Ámbito de proyecto (skills y MCP por repositorio)
labels: type:extension, area:core, priority:P2, complexity:L
milestone: Extensiones
deps: 23, 25
---
## Objetivo
Gestionar también la configuración de proyecto: `.mcp.json`, `.claude/skills`, `.agents/skills`, `.codex/config.toml`.

## Contexto
ADR-009 limita el MVP al ámbito de usuario. `harness-formats.md` documenta los ámbitos de proyecto.

## Alcance
Diseño (ADR) de cómo se seleccionan proyectos en la UI, extensión de `HarnessPaths`/`AdapterContext` con `scope`, cambios de contrato necesarios (issue `contract-change`), implementación en adaptadores, UI de selector de proyecto.

## Fuera de alcance
Ámbito `local` de Claude (`projects[path].mcpServers`) salvo que el ADR lo incluya.

## Dependencias
Depende de: #23, #25.

## Interfaces y archivos relevantes
A definir por el ADR; probablemente se divide en varias issues.

## Requisitos de implementación
Respetar la confianza (*trust*) de proyecto de cada harness.

## Criterios de aceptación
- [ ] ADR aprobado y desglose en issues creado.

## Requisitos de testing
Definidos en las sub-issues.

===ISSUE 48
title: feat(core): Almacenamiento de secretos en el llavero del sistema operativo
labels: type:extension, area:core, priority:P2, complexity:M
milestone: Extensiones
deps: 13, 25
---
## Objetivo
Evitar guardar secretos literales en `registry.json` y en ficheros nativos usando el llavero del SO.

## Contexto
ADR-008. Canonfig usa `fromSecret` + lanzador. `reuse-evaluation.md §1`.

## Alcance
Evaluar `@napi-rs/keyring` (u otra); nuevo `SecretValue` `{ fromSecret: id }` (cambio de contrato); cómo se entrega el secreto al harness (variable de entorno del lanzador vs. wrapper) con ADR.

## Fuera de alcance
Sincronización de secretos entre máquinas.

## Dependencias
Depende de: #13, #25.

## Interfaces y archivos relevantes
`packages/core/src/secrets/**`, `docs/adr/`.

## Requisitos de implementación
Funcionar en macOS (Keychain) y Linux (Secret Service), degradando con aviso.

## Criterios de aceptación
- [ ] ADR aprobado; prototipo funcional en macOS.

## Requisitos de testing
Tests con llavero simulado.

===ISSUE 49
title: feat: Detección de cambios externos (drift) y refresco automático
labels: type:extension, area:core, priority:P2, complexity:M
milestone: Extensiones
deps: 22, 40
---
## Objetivo
Detectar cuándo los ficheros de configuración cambian fuera de Agent Hub (edición manual, `claude mcp add`, `npx skills`) y refrescar la UI.

## Contexto
PRD §4.2 (watch fuera del MVP).

## Alcance
`fs.watch` de los ficheros relevantes con *debounce*; evento SSE `/api/events`; la UI invalida consultas; aviso si hay un plan pendiente afectado.

## Fuera de alcance
Resolución automática de conflictos.

## Dependencias
Depende de: #22, #40.

## Interfaces y archivos relevantes
`apps/server/src/events.ts`, `packages/core/src/services/watch.ts`, hook en `apps/web/src/api/`.

## Requisitos de implementación
Bajo consumo; desactivable.

## Criterios de aceptación
- [ ] Editar `config.toml` a mano refresca la vista en < 2 s.

## Requisitos de testing
Integración con sandbox.

===ISSUE 50
title: spike: Empaquetado como aplicación de escritorio (Tauri vs Electron)
labels: type:extension, area:infra, priority:P2, complexity:M
milestone: Extensiones
deps: 40
---
## Objetivo
Evaluar y prototipar una app de escritorio que reutilice server + web.

## Contexto
ADR-001; `ARCHITECTURE.md §2`.

## Alcance
Prototipo con Tauri (Node como sidecar) y con Electron; comparar tamaño, firma/notarización en macOS, actualizaciones, seguridad. ADR con recomendación.

## Fuera de alcance
Publicación.

## Dependencias
Depende de: #40.

## Interfaces y archivos relevantes
`apps/desktop-*` (prototipos), `docs/adr/`.

## Requisitos de implementación
Sin cambios en `core`/`server` salvo lo imprescindible (issue aparte).

## Criterios de aceptación
- [ ] ADR con medidas reales y recomendación.

## Requisitos de testing
Arranque del prototipo en macOS.

===ISSUE 51
title: feat: Adoptar skills externas en el almacén gestionado
labels: type:extension, area:core, priority:P2, complexity:M
milestone: Extensiones
deps: 23
---
## Objetivo
Permitir convertir una skill existente (no gestionada) en gestionada: copiarla al almacén y sustituir los directorios por symlinks, para poder asignarla a otros harnesses y actualizarla.

## Contexto
`ARCHITECTURE.md §6.1` (skills externas). En el MVP las externas solo se activan/desactivan.

## Alcance
`SkillService.planAdopt({ name, fromHarness })`; manejo de skills ya enlazadas (p. ej. a `~/.oleafly/skills`): registrar como `local` en modo `link` sin copiar; UI: acción "Gestionar con Agent Hub".

## Fuera de alcance
Skills de `npx skills` (riesgo de pisar su lock): solo con aviso explícito.

## Dependencias
Depende de: #23.

## Interfaces y archivos relevantes
`packages/core/src/services/skills.ts` (nueva función), ruta y UI asociadas (coordinar).

## Requisitos de implementación
Backup y plan como cualquier otra operación.

## Criterios de aceptación
- [ ] Adoptar una skill real de directorio → disco equivalente + registro actualizado.

## Requisitos de testing
Integración con sandbox.

===ISSUE 52
title: spike: Explorador de skills (skills.sh) y evaluación de la librería `skills`
labels: type:extension, area:core, priority:P2, complexity:M
milestone: Extensiones
deps: 21, 36
---
## Objetivo
Evaluar la búsqueda de skills públicas y el uso de la librería `skills` (vercel-labs) como motor alternativo de descubrimiento/instalación.

## Contexto
`docs/research/reuse-evaluation.md §2`.

## Alcance
Comprobar la API de búsqueda de skills.sh (si existe y sus términos), la librería `skills` (`resolveSource`, `listSkills`) con telemetría desactivada; ADR con recomendación; prototipo de pantalla "Explorar".

## Fuera de alcance
Escribir el lock de `npx skills`.

## Dependencias
Depende de: #21, #36.

## Interfaces y archivos relevantes
`docs/adr/`, prototipo en rama.

## Requisitos de implementación
Respetar términos de uso de los servicios.

## Criterios de aceptación
- [ ] ADR con decisión.

## Requisitos de testing
N/A (spike).

===ISSUE 53
title: feat: Comprobación de salud de servidores MCP
labels: type:extension, area:core, priority:P2, complexity:M
milestone: Extensiones
deps: 25
---
## Objetivo
Permitir, bajo petición explícita del usuario, arrancar un servidor MCP y listar sus herramientas para comprobar que funciona.

## Contexto
`ARCHITECTURE.md §7`: implica ejecutar comandos arbitrarios; fuera del MVP.

## Alcance
ADR de seguridad (confirmación explícita, timeout, sin heredar el entorno completo), cliente MCP (`@modelcontextprotocol/sdk`), UI "Probar conexión".

## Fuera de alcance
Monitorización continua.

## Dependencias
Depende de: #25.

## Interfaces y archivos relevantes
`packages/core/src/services/mcp-health.ts`, ruta y UI asociadas.

## Requisitos de implementación
Nunca automático; siempre con confirmación.

## Criterios de aceptación
- [ ] ADR aprobado; prueba con un servidor stdio de ejemplo.

## Requisitos de testing
Servidor MCP de prueba en fixtures.

===ISSUE 54
title: feat(web): Internacionalización completa ES/EN
labels: type:extension, area:web, priority:P2, complexity:S, good first issue, reserved:human
milestone: Extensiones
deps: 40
---
## Objetivo
Interfaz completamente traducida a español e inglés con selector de idioma.

## Contexto
PRD §6 (idioma); el shell (#30) externaliza cadenas.

## Alcance
Completar `es.ts`/`en.ts`, selector persistido en `localStorage`, detección del idioma del navegador, test que falle si falta una clave.

## Fuera de alcance
Otros idiomas.

## Dependencias
Depende de: #40.

## Interfaces y archivos relevantes
`apps/web/src/i18n/**`, selector en la cabecera.

## Requisitos de implementación
Sin librerías pesadas salvo justificación.

## Criterios de aceptación
- [ ] Todas las pantallas en ambos idiomas; test de claves completas.

## Requisitos de testing
Test de paridad de claves.

===ISSUE 55
title: chore(web): Auditoría de accesibilidad
labels: type:extension, area:web, priority:P2, complexity:S, reserved:human
milestone: Extensiones
deps: 40
---
## Objetivo
Verificar y corregir la accesibilidad de la interfaz (WCAG 2.2 AA).

## Contexto
PRD §6 (accesibilidad).

## Alcance
Auditoría con axe + navegación por teclado + lector de pantalla (VoiceOver) de todas las vistas; informe; correcciones menores; issues para las mayores.

## Fuera de alcance
Rediseño.

## Dependencias
Depende de: #40.

## Interfaces y archivos relevantes
`apps/web/src/**` (correcciones puntuales), `docs/accessibility.md`.

## Requisitos de implementación
Priorizar la matriz de interruptores y el diálogo de revisión.

## Criterios de aceptación
- [ ] Informe publicado; 0 errores de axe.

## Requisitos de testing
Tests axe en las vistas principales.

===ISSUE 56
title: 📋 Seguimiento del MVP (panel del orquestador)
labels: type:tracking, priority:P0
milestone: M4 · Integración
deps:
---
## Objetivo
Issue de seguimiento donde el orquestador mantiene el estado global del proyecto (ver `docs/ORCHESTRATION.md §9`).

## Contexto
Plan y grafo de dependencias en `docs/PLAN.md`.

## Alcance
Comentario fijado y actualizado con: ola actual, responsables, ramas/worktrees, bloqueos, PRs pendientes, conflictos, progreso.

## Fuera de alcance
Implementación.

## Dependencias
Ninguna (no se cierra hasta publicar el MVP).

## Interfaces y archivos relevantes
`docs/PLAN.md`.

## Requisitos de implementación
N/A.

## Criterios de aceptación
- [ ] Todas las issues del MVP (#1–#44) cerradas.

## Requisitos de testing
N/A.
