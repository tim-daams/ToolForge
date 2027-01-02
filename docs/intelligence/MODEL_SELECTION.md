# Model selection

## Recommendation: evaluate Qwen3-4B first

Qwen3 is the first family to test because the official Qwen project publishes open model weights under Apache 2.0, supports many languages, documents local execution, and describes tool-use support.

Candidate:
- Family: Qwen3
- Initial size: 4B instruct checkpoint
- Runtime: Ollama locally
- License: Apache 2.0 for the Qwen3 open-weight releases; verify the exact checkpoint's model card and included notices before use.
- Purpose: Dutch/English assistant, instruction following, structured planning, and tool-call experiments.

A 4B checkpoint is a starting point for compatibility testing, not a guarantee of useful speed or quality on every computer. Actual performance depends on RAM, available VRAM, CPU, quantization, context length, and operating system.

## Alternative to compare

Phi-4-mini-instruct can be evaluated as a smaller alternative if Qwen3-4B is too slow or memory hungry. Confirm the exact model repository's license and usage terms before adopting it.

## Evaluation before choosing a permanent model

Test both candidates on the same small set of real tasks:
1. Dutch and English conversation quality.
2. Following detailed instructions without inventing facts.
3. Planning a multi-step task.
4. Producing valid structured JSON.
5. Correctly requesting a tool rather than claiming a tool was used.
6. Refusing actions outside its permissions.
7. Memory retrieval accuracy.
8. Speed and memory use on the actual available computer.

Keep a short human-reviewed scorecard. Do not select based on benchmark headlines alone.

## Open weights versus open source

"Open source AI" is used loosely. Qwen3 is open-weight under Apache 2.0, which permits broad use and modification subject to the license. The complete original training corpus and every training detail are not thereby made public. ToolForge should describe it accurately as a self-hosted open-weight model.
