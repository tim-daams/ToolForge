# Zero-budget roadmap

This roadmap deliberately avoids purchases and new services.

## Stage 0 — foundation (now)
- [x] Record zero-new-spend constraints.
- [x] Choose Qwen3-4B as the first model candidate.
- [x] Keep production ToolForge untouched.
- [x] Define local-only architecture and safety boundaries.
- [ ] Check the actual computer's operating system, RAM, CPU, and GPU before downloading model weights.

## Stage 1 — local proof of concept
Only proceed if the existing computer can run a small quantized model acceptably.
- Install Ollama from its official free distribution.
- Download one small Qwen3 checkpoint.
- Run a local prompt test.
- Record model version, quantization, RAM/VRAM use, speed, and quality.
- Keep all inference local; no API key or paid endpoint.

## Stage 2 — local assistant shell
- Create a small Python/FastAPI service.
- Add a local model adapter with no paid-provider fallback.
- Add a minimal local chat UI.
- Add automated tests for provider isolation and error handling.

## Stage 3 — memory
- Use SQLite on the local machine.
- Add explicit memory approval, source, confidence, correction, export, and deletion.
- Test retrieval and prevent unapproved content from becoming permanent memory.

## Stage 4 — bounded agents
- Add planning and a resumable task queue.
- Start with read-only tools.
- Add per-tool permission checks and an audit log.
- Require explicit approval for external, destructive, financial, or public actions.

## Stage 5 — reviewed learning
- Collect user-approved examples and corrections.
- Build a versioned evaluation dataset.
- Investigate LoRA fine-tuning only if there is enough quality data and existing hardware can support it.
- Never let the agent silently train on arbitrary user content or update active weights online.

## Stop conditions
- If the current hardware cannot run the model, do not rent GPUs.
- If a component requires a paid tier or metered API, do not add it.
- If free-tier limits change, pause and reassess instead of incurring charges.
- Do not publish, merge to production, or expose a local agent publicly without a separate security review.
