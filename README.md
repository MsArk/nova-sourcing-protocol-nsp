# Nova Runner MCP Server

Un servidor MCP (Model Context Protocol) que utiliza **Playwright** y **Bun** para ejecutar planes de sourcing automatizados en **InfoJobs** y **LinkedIn**.

Diseñado para trabajar en conjunto con el GPT "Nova", este servidor recibe planes de sourcing estructurados y devuelve perfiles unificados y rankeados.

## Características

- 🚀 **Runtime**: Bun (rápido, soporte nativo de TS).
- 📦 **Gestor de paquetes**: pnpm.
- 🏗️ **Arquitectura**: Clean Architecture (Entidades, Casos de Uso, Adaptadores).
- 🔍 **Fuentes**: InfoJobs (extracción completa) y LinkedIn (modo interactivo).
- ⚖️ **Ranking**: Sistema basado en Scorecard con detección de dealbreakers y evidencias.
- 🛠️ **Seguridad**: Modo interactivo para logins manuales y manejo de captchas.

## Requisitos

- [Bun](https://bun.sh/) instalado.
- [pnpm](https://pnpm.io/) instalado.

## Instalación

```bash
pnpm install
bunx playwright install chromium
```

## Configuración

Copia el archivo `.env.example` a `.env` y ajusta los valores:

```bash
cp .env.example .env
```

## Uso

### Desarrollo

```bash
pnpm run dev
```

### Build

```bash
pnpm run build
```

## Pruebas

Este proyecto utiliza **Bun** para las pruebas. Puedes ejecutar el conjunto de pruebas con:

```bash
pnpm run test
```

También puedes ejecutar una prueba específica:

```bash
bun test tests/health.test.ts
```

### Conexión con MCP Inspector

```bash
npx @modelcontextprotocol/inspector bun run src/server.ts
```

## Pruebas Reales

Para verificar que el sistema de scraping funciona con datos en vivo, puedes usar el script de prueba real:

```bash
bun run tests/real_run.ts
```

> [!IMPORTANT]
> **Manejo de Bloqueos:** Sitios como InfoJobs y LinkedIn utilizan sistemas anti-bot (como Cloudflare). Si el script anterior devuelve 0 resultados, es probable que se haya activado un CAPTCHA. En ese caso, usa el **Modo Interactivo**.

## MCP Tools

### `run_sourcing_plan`

Ejecuta un plan completo.
**Payload de ejemplo:**

```json
{
  "runId": "job-123",
  "roleName": "Senior React Developer",
  "sources": ["infojobs", "linkedin"],
  "plan": {
    "mustHaves": ["React", "TypeScript"],
    "niceToHaves": ["Next.js"],
    "dealbreakers": ["Java", "PHP"],
    "scorecard": {
      "criteria": [
        {
          "name": "Experiencia React",
          "weight": 50,
          "evidence": ["React", "Redux"]
        },
        { "name": "TypeScript", "weight": 50, "evidence": ["TypeScript", "TS"] }
      ]
    },
    "keywords": {
      "es": ["React Developer", "Frontend"],
      "en": ["React Engineer"]
    },
    "booleans": {
      "linkedin": {
        "surgical": "React AND TypeScript",
        "balanced": "React AND (TypeScript OR Frontend)",
        "wide": "React OR Frontend"
      }
    },
    "sourcingPlan": "Buscar en InfoJobs primero, luego LinkedIn con el boolean balanced."
  },
  "limits": { "maxPages": 2, "maxItems": 5 },
  "mode": "headless"
}
```

### `search_infojobs`

Busca directamente en InfoJobs.

```json
{
  "query": "Frontend Senior",
  "maxPages": 2
}
```

## Ejemplos de Flujo de Trabajo

### 1. Verificar Salud del Servidor

Puedes usar la herramienta `healthcheck` para confirmar que el servidor responde correctamente:

**Llamada:** `healthcheck({})`
**Respuesta:** `{"status": "ok", "version": "1.0.0", "runtime": "bun"}`

### 2. Ejecutar un Plan de Sourcing (Modo Headless)

Ideal para ejecuciones rápidas donde no se requiere intervención humana.

### 3. Ejecutar un Plan de Sourcing (Modo Interactivo)

Al cambiar `"mode": "interactive"`, Playwright abrirá una ventana del navegador. Esto es esencial cuando:

- InfoJobs muestra un CAPTCHA ("¿Eres humano o un robot?").
- Necesitas iniciar sesión manualmente en LinkedIn.

Una vez resuelto el bloqueo manualmente en la ventana del navegador, el script continuará con la extracción automáticamente.

## Estructura del Proyecto

- `src/schemas`: Definiciones de Zod y tipos.
- `src/playwright`: Adaptadores de navegación y selectores.
- `src/ranking`: Lógica de puntuación y filtrado.
- `src/utils`: Logging, gestión de artefactos y utilidades.

## Licencia

MIT
