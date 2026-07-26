const FUNCTIONS = {
  answer: {
    title: "Answer Questions",
    placeholder: "Ask a factual question...",
    examples: [
      "What is the capital of France?",
      "Can you explain the significance of the Eiffel Tower?",
      "Tell me three facts about Paris.",
    ],
  },
  summarize: {
    title: "Summarize Text",
    placeholder: "Paste a block of text to summarize...",
    examples: [
      "Summarize the following in 3 sentences: [paste article text]",
      "What are the main points of this text: [paste text]",
      "Give a brief overview of this document: [paste document]",
    ],
  },
  creative: {
    title: "Generate Creative Content",
    placeholder: "Describe what you'd like written...",
    examples: [
      "Write a short story about a dragon and a princess.",
      "Create a poem about autumn.",
      "Generate an idea for a science fiction novel.",
    ],
  },
};

let currentFn = "answer";
let lastResult = null;
let isProcessing = false;

const tabs = document.querySelectorAll(".tab");
const panelTitle = document.getElementById("panelTitle");
const examplesEl = document.getElementById("examples");
const userInput = document.getElementById("userInput");
const runBtn = document.getElementById("runBtn");
const statusEl = document.getElementById("status");
const outputWrap = document.getElementById("outputWrap");
const outputEl = document.getElementById("output");
const elapsedEl = document.getElementById("elapsed");
const fbThanks = document.getElementById("fbThanks");

function renderFunction(fn) {
  currentFn = fn;
  const cfg = FUNCTIONS[fn];
  panelTitle.textContent = cfg.title;
  userInput.placeholder = cfg.placeholder;
  examplesEl.innerHTML = "";
  cfg.examples.forEach((ex, index) => {
    const chip = document.createElement("button");
    chip.className = "example-chip";
    chip.textContent = ex.length > 44 ? ex.slice(0, 44) + "…" : ex;
    chip.title = ex;
    chip.style.animationDelay = `${index * 0.05}s`;
    chip.onclick = () => { userInput.value = ex; userInput.focus(); };
    examplesEl.appendChild(chip);
  });
  outputWrap.classList.add("hidden");
  fbThanks.textContent = "";
  document.querySelectorAll(".fb-btn").forEach((b) => b.classList.remove("selected"));
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => { t.classList.remove("active"); t.setAttribute("aria-selected", "false"); });
    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    renderFunction(tab.dataset.fn);
  });
});

function typeWriter(element, text, speed = 10) {
  let i = 0;
  element.textContent = "";
  function type() {
    if (i < text.length) {
      element.textContent += text.charAt(i);
      i++;
      setTimeout(type, speed);
    }
  }
  type();
}

async function runPrompt() {
  if (isProcessing) return;
  
  const text = userInput.value.trim();
  if (!text) {
    userInput.focus();
    return;
  }
  
  isProcessing = true;
  runBtn.disabled = true;
  statusEl.textContent = "Processing...";
  outputWrap.classList.remove("hidden");
  outputEl.classList.remove("error");
  outputEl.textContent = "";
  fbThanks.textContent = "";
  document.querySelectorAll(".fb-btn").forEach((b) => b.classList.remove("selected"));

  const startTime = performance.now();

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000);

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ function: currentFn, input: text }),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    const data = await res.json();

    if (!res.ok || data.error) {
      outputEl.classList.add("error");
      outputEl.textContent = "Error: " + (data.error || "Something went wrong.");
      elapsedEl.textContent = "";
      lastResult = null;
    } else {
      elapsedEl.textContent = data.elapsed_ms + " ms";
      lastResult = {
        request_id: data.request_id,
        function: currentFn,
        input: text,
        reply: data.reply,
      };
      
      typeWriter(outputEl, data.reply, 5);
    }
  } catch (err) {
    outputEl.classList.add("error");
    outputEl.textContent = "Network error: " + err.message;
    lastResult = null;
  } finally {
    isProcessing = false;
    runBtn.disabled = false;
    statusEl.textContent = "";
  }
}

let debounceTimer;
const debouncedRun = () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(runPrompt, 300);
};

runBtn.addEventListener("click", runPrompt);
userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    runPrompt();
  }
});

document.querySelectorAll(".fb-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    if (!lastResult) return;
    document.querySelectorAll(".fb-btn").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    const helpful = btn.dataset.val === "yes";
    fbThanks.textContent = "saved — thank you";
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...lastResult, helpful }),
      });
    } catch (e) {
      fbThanks.textContent = "(feedback not saved — offline)";
    }
  });
});

renderFunction("answer");
