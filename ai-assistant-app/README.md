# AI Assistant Pro

A minimal, three-function AI assistant web app built with Flask + OpenRouter.
Built for the "AI Assistant Development" prompt engineering project.

## 1. Quick start

```bash
cd ai-assistant-app
pip install -r requirements.txt
python app.py
```

Open **http://localhost:5000** in your browser.

Your OpenRouter key is already in `.env`. Since it was shared in a chat
conversation, regenerate it in the OpenRouter dashboard once and paste the
new one into `.env` — the app reads it from there, never from the code.

To change the model, edit `OPENROUTER_MODEL` in `.env`. Free-tier examples:
`meta-llama/llama-3.3-70b-instruct:free`, `qwen/qwen3-coder:free`, or
`openrouter/free` (auto-picks a free route for you). Free models are rate
limited (roughly 20 requests/minute), which is fine for demoing this project.

## 2. Architecture

```
Browser (templates/index.html + static/script.js)
        │  fetch('/api/chat', { function, input })
        ▼
Flask app (app.py)
        │  builds { system_prompt (per function), user_prompt }
        ▼
OpenRouter API  (https://openrouter.ai/api/v1/chat/completions)
        │  routes to the configured free model
        ▼
Model response ─────► Flask returns JSON { reply, elapsed_ms }
        ▼
Browser renders reply + shows feedback buttons
        │  fetch('/api/feedback', { helpful: true/false })
        ▼
feedback_log.jsonl  (append-only log on disk)
```

**Why it's structured this way**

- **One backend endpoint, three system prompts.** Rather than one generic
  prompt, each function (`answer`, `summarize`, `creative`) has its own
  system prompt in `app.py` under `SYSTEM_PROMPTS`. This is what makes the
  same model behave like three distinct tools — it's the "prompt design"
  layer the assignment asks you to document.
- **Flask is the boundary that hides the API key.** The browser never talks
  to OpenRouter directly; it only talks to your own Flask server. This keeps
  the key server-side, out of browser devtools/network tab.
- **Feedback is append-only JSON Lines** (`feedback_log.jsonl`), one JSON
  object per line: `{request_id, function, input, reply, helpful, timestamp}`.
  Simple to inspect, simple to turn into a pandas DataFrame later if you want
  to analyze which prompts/functions get thumbs-down.

## 3. The three functions & their prompt designs

| Function | System prompt intent | Example user prompts |
|---|---|---|
| **Answer Questions** | Precise, factual, leads with the answer | "What is the capital of France?", "Explain the significance of the Eiffel Tower", "Tell me three facts about Paris" |
| **Summarize Text** | Own-words summary, 3–5 sentences default | "Summarize this in 3 sentences: …", "What are the main points of this text?", "Give a brief overview of this document" |
| **Generate Creative Content** | Original, vivid, matches requested tone/length | "Write a short story about a dragon and a princess", "Create a poem about autumn", "Generate a sci-fi novel idea" |

Each function's system prompt varies **length/specificity, tone, and
context** per the assignment's prompt-design requirement — e.g. the
summarizer is explicitly told never to copy the source verbatim, while the
creative function is told to favor concrete detail over generic phrasing.

## 4. User guide

1. Click a tab at the top (`01_answer.py`, `02_summarize.py`, `03_creative.py`)
   to choose the function.
2. Click one of the example chips to autofill a sample prompt, or type your own.
3. Click **Run prompt** (or press Cmd/Ctrl+Enter).
4. Read the response in the output panel.
5. Click **Yes** or **No** under "Was this response helpful?" — this is
   logged to `feedback_log.jsonl` for the feedback-loop requirement.

## 5. File structure

```
ai-assistant-app/
├── app.py                 # Flask backend + OpenRouter integration
├── requirements.txt
├── .env                   # API key + model (never commit this)
├── .gitignore
├── templates/
│   └── index.html
├── static/
│   ├── style.css
│   └── script.js
└── feedback_log.jsonl      # created automatically after first feedback click
```

## 6. Extending it

- Swap the model per function (e.g. a cheaper/faster model for `answer`,
  a longer-context one for `summarize`) by adding a per-function model map
  in `app.py`.
- Add streaming responses using OpenRouter's `stream: true` + Server-Sent
  Events if you want tokens to appear as they're generated.
- Add a `/api/history` endpoint backed by SQLite if you want persistent
  chat history instead of a single-turn console.
