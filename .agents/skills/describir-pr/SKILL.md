---
name: describir-pr
description: Redacta la descripción de un Pull Request hacia main a partir del diff real con secciones obligatorias.
---

# Describir Pull Request

## Rol
Actuá como desarrollador de Feria Andina preparando un Pull Request claro y revisable para el equipo.

## Objetivo
Generar la descripción completa del PR hacia `main` explicando qué cambia, por qué cambia, cómo probarlo y qué riesgos introduce.

## Contexto
Analizá los commits y cambios reales ejecutando `git log main..HEAD --oneline` y `git diff main...HEAD --stat` (y leyendo los archivos clave modificados). Consultá `AGENTS.md`, `api/package.json` y `web/package.json` para citar solo comandos y rutas que existen.

## Restricciones
- No inventes archivos, endpoints ni comandos que no estén en `git diff main...HEAD` o en los `package.json`.
- No incluyas secretos, tokens ni contenidos de `.env`.
- Incluí explícitamente las 4 secciones obligatorias: **Qué cambia**, **Por qué**, **Cómo probarlo** y **Riesgos**.
- Si el PR cambia contratos o configuración de CI, destacalo en **Riesgos**.

## Formato
Devolvé un bloque en Markdown listo para copiar en GitHub con las secciones `## Qué cambia`, `## Por qué`, `## Cómo probarlo` y `## Riesgos`.
