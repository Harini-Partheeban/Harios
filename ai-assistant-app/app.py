"""
AI Assistant Pro - Flask backend
---------------------------------
Talks to OpenRouter (OpenAI-compatible API) to power three assistant functions:
  1. Answer Questions
  2. Summarize Text
  3. Generate Creative Content

Also stores lightweight user feedback (yes/no) to a local JSON log file,
which satisfies the "Feedback Loop" requirement from the assignment.
"""

import os
import json
import time
import uuid
from datetime import datetime

import requests
from flask import Flask, request, jsonify, render_template
from dotenv import load_dotenv

load_dotenv()  # reads variables from a local .env file

app = Flask(__name__)

OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
OPENROUTER_MODEL = os.environ.get("OPENROUTER_MODEL", "openrouter/free")
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
FEEDBACK_LOG = os.path.join(os.path.dirname(__file__), "feedback_log.jsonl")

# List of free models to try as fallbacks
FREE_MODELS = [
    "openrouter/free",
    "deepseek/deepseek-r1:free",
    "qwen/qwen3-coder:free",
    "meta-llama/llama-3.2-3b-instruct:free",
]

# ---------------------------------------------------------------------------
# System prompts per function.
# Keeping these separate (rather than one generic prompt) is what makes each
# function behave distinctly and reliably - this is the "prompt design" layer
# the assignment asks you to document.
# ---------------------------------------------------------------------------
SYSTEM_PROMPTS = {
    "answer": (
        "You are a precise, factual assistant. Answer the user's question directly "
        "and concisely. If the question has a short factual answer, lead with it in "
        "the first sentence, then add 1-3 sentences of useful context. If you are not "
        "sure of something, say so plainly instead of guessing."
    ),
    "summarize": (
        "You are a summarization assistant. Given a block of text, produce a clear "
        "summary that captures the main points and key facts, in your own words. "
        "Default to 3-5 sentences unless the user specifies a different length. "
        "Never simply copy long stretches of the original text verbatim."
    ),
    "creative": (
        "You are a creative writing assistant. Write engaging, original content "
        "(stories, poems, essays, ideas) based on the user's request. Match the tone, "
        "length, and format implied by the request. Favor vivid, concrete detail over "
        "generic phrasing."
    ),
}

FUNCTION_LABELS = {
    "answer": "Answer Questions",
    "summarize": "Summarize Text",
    "creative": "Generate Creative Content",
}


def call_openrouter(system_prompt: str, user_prompt: str) -> str:
    if not OPENROUTER_API_KEY:
        raise RuntimeError(
            "No OpenRouter API key found. Set OPENROUTER_API_KEY in your .env file."
        )

    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        # Optional but recommended by OpenRouter for their leaderboard/analytics:
        "HTTP-Referer": "http://localhost:5000",
        "X-Title": "Harios",
    }
    
    # Try the configured model first, then fallback to other free models
    models_to_try = [OPENROUTER_MODEL] + [m for m in FREE_MODELS if m != OPENROUTER_MODEL]
    
    for model in models_to_try:
        payload = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.7,
            "max_tokens": 800,
        }

        resp = requests.post(OPENROUTER_URL, headers=headers, json=payload, timeout=60)

        if resp.status_code == 200:
            data = resp.json()
            return data["choices"][0]["message"]["content"].strip()
        else:
            # Try next model if this one fails
            continue

    # If all models failed, surface the last error
    try:
        detail = resp.json().get("error", {}).get("message", resp.text)
    except Exception:
        detail = resp.text
    raise RuntimeError(f"OpenRouter error ({resp.status_code}): {detail}")


@app.route("/")
def index():
    return render_template("index.html", functions=FUNCTION_LABELS)


@app.route("/api/chat", methods=["POST"])
def chat():
    body = request.get_json(force=True, silent=True) or {}
    function = body.get("function")
    user_input = (body.get("input") or "").strip()

    if function not in SYSTEM_PROMPTS:
        return jsonify({"error": "Unknown function."}), 400
    if not user_input:
        return jsonify({"error": "Please enter something first."}), 400

    request_id = str(uuid.uuid4())
    started = time.time()
    try:
        reply = call_openrouter(SYSTEM_PROMPTS[function], user_input)
        return jsonify({
            "request_id": request_id,
            "function": function,
            "reply": reply,
            "elapsed_ms": int((time.time() - started) * 1000),
        })
    except Exception as exc:
        return jsonify({"request_id": request_id, "error": str(exc)}), 500


@app.route("/api/feedback", methods=["POST"])
def feedback():
    body = request.get_json(force=True, silent=True) or {}
    entry = {
        "request_id": body.get("request_id"),
        "function": body.get("function"),
        "input": body.get("input"),
        "reply": body.get("reply"),
        "helpful": body.get("helpful"),  # True / False
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }
    with open(FEEDBACK_LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
