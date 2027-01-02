# ToolForge Intelligence

A long-term, zero-new-spend initiative to build a locally operated AI assistant and agent system for ToolForge.

## Non-negotiable constraints

- No paid model APIs (OpenAI, Anthropic, Google, etc.).
- No paid GPU rental, inference service, vector database, automation platform, or new hosting.
- No new subscription or infrastructure purchase.
- Development and inference stay on hardware already available to the owner.
- Do not deploy this project to the production ToolForge website.
- If existing hardware cannot run a useful model, pause model execution rather than silently switching to a paid service.

"100% free" here means no additional software, API, hosting, or subscription charges. Electricity, existing internet access, and already-owned hardware are not literally cost-free.

## First model candidate

**Qwen3-4B-Instruct** is the initial candidate to evaluate. The Qwen3 project publishes open weights under Apache 2.0 and documents local execution with Ollama and llama.cpp. Verify the exact model card and license of the precise checkpoint before downloading or redistributing it.

This is an open-weight model, not a claim that the full training dataset and training process are open source.

## Initial local stack

- Model runtime: Ollama (local only).
- Alternative runtime: llama.cpp.
- Application API: Python + FastAPI, only when implementation starts.
- Initial memory store: SQLite (local file, no hosted database).
- Embeddings/search: defer until needed; prefer local open-source components.
- Frontend: keep separate from the existing public ToolForge site until the local prototype is proven.

## Current status

This branch is documentation and architecture only. It adds no runtime code, secrets, dependencies, API calls, deployments, or changes to the live website.

See:
- [Architecture](./ARCHITECTURE.md)
- [Model selection](./MODEL_SELECTION.md)
- [Roadmap](./ROADMAP.md)
