# ToolForge Intelligence — architecture

## Target

A private AI system that can reason, retain approved memories, plan tasks, use explicitly granted tools, and improve through reviewed examples. It must remain usable without calling a third-party model API.

## Architecture

```text
Local browser UI
      |
      v
Local FastAPI application
      |
      +---- Model adapter ---- Ollama ---- Qwen3 local weights
      |
      +---- Memory service ---- SQLite database
      |
      +---- Task runner ------ allowlisted local tools
      |
      +---- Feedback store --- reviewed examples for later training
```

All components run on a computer already owned by the user. No cloud model endpoint or hosted vector database is part of the zero-cost baseline.

## Components and boundaries

### Model adapter
- Talks only to the local Ollama endpoint by default.
- Has no fallback to commercial APIs.
- Reports clearly when the local model is unavailable.
- Keeps model name and runtime configurable, so another local model can be evaluated.

### Memory service
- Separates user preferences, project facts, task history, and reviewed lessons.
- Stores source, timestamp, confidence, and user approval state for memories.
- Supports correction and deletion.
- Does not treat every conversation as permanent memory.
- Uses SQLite initially; no Supabase dependency for the local prototype.

### Agent/task runner
- Converts a request into a proposed plan and discrete steps.
- Starts with read-only tools.
- Uses an explicit allowlist; no arbitrary shell execution.
- Requires confirmation before external or destructive actions (email sending, publishing, payments, deleting data, changing account settings).
- Records tool inputs, outputs, errors, and final task status.

### Learning pipeline
- Stores candidate examples separately from active model weights.
- Only user-reviewed examples may enter a training dataset.
- No automatic online weight updates.
- Training/LoRA is deferred until there is enough reviewed data and suitable existing hardware.
- Every new model adapter must pass a repeatable evaluation set before replacing the current model.

## Security and privacy
- Local-only binding by default; do not expose Ollama or FastAPI to the public internet.
- Never commit API keys, passwords, private user data, model weights, or database files.
- Keep secrets out of browser JavaScript and Git.
- Apply per-tool permissions and least privilege.
- Keep an audit trail for agent actions.
- Provide export and deletion for stored memories.
- Treat files, websites, and tool outputs as untrusted input.

## Production separation
This is not a production feature and must not be added to the live ToolForge site yet. The current static site/Vercel project remains untouched. A future remote deployment would require a separate cost, privacy, security, and infrastructure decision.
