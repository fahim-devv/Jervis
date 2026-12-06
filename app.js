const $ = (id) => document.getElementById(id);
const messages = $("messages");
const chatInput = $("chatInput");
const micBtn = $("micBtn");
const micText = $("micText");
const voiceHint = $("voiceHint");
const transcriptText = $("transcriptText");
const assistantPanel = document.querySelector(".assistant-panel");
const orbLabel = $("orbLabel");
let recognition = null;
let listening = false;
let cameraStream = null;
let chatHistory = [];
let speakResponses = true;
let confirmNavigation = false;
let toastTimer;

function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
}
function setStatus(text) { $("systemStatus").textContent = text; }
function addMessage(role, text) {
  const wrap = document.createElement("div");
  wrap.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "assistant" ? "J" : "Y";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  const name = document.createElement("span");
  name.className = "message-name";
  name.textContent = role === "assistant" ? "JARVIS" : "YOU";
  const content = document.createElement("span");
  content.textContent = text;
  bubble.append(name, content);
  wrap.append(avatar, bubble);
  messages.append(wrap);
  messages.scrollTop = messages.scrollHeight;
}
function speak(text) {
  if (!speakResponses || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 1;
  window.speechSynthesis.speak(utterance);
}
function normalize(text) {
  return text.toLowerCase().trim().replace(/[.!?,]/g, "").replace(/\s+/g, " ");
}
function safeNavigate(url, label) {
  if (confirmNavigation && !window.confirm(`JARVIS wants to open ${label}. Continue?`)) return;
  window.location.assign(url);
}
function executeCommand(raw) {
  const text = normalize(raw);
  let match;

  if (/^(stop listening|cancel listening|never mind)$/.test(text)) {
    stopListening(); toast("Voice input stopped."); return true;
  }
  if (/^(go back|back)$/.test(text)) { history.back(); return true; }
  if (/^(go forward|forward)$/.test(text)) { history.forward(); return true; }
  if (/^(refresh|reload page)$/.test(text)) { location.reload(); return true; }
  if (/^(scroll down|move down)$/.test(text)) { window.scrollBy({ top: Math.max(450, innerHeight * .7), behavior: "smooth" }); return true; }
  if (/^(scroll up|move up)$/.test(text)) { window.scrollBy({ top: -Math.max(450, innerHeight * .7), behavior: "smooth" }); return true; }
  if (/^(scroll to top|go to top)$/.test(text)) { window.scrollTo({ top: 0, behavior: "smooth" }); return true; }
  if (/^(scroll to bottom|go to bottom)$/.test(text)) { window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); return true; }
  if (/^(stop speaking|be quiet|silence)$/.test(text)) { window.speechSynthesis?.cancel(); toast("Voice stopped."); return true; }

  if ((match = text.match(/^(?:search|google)\s+(.+?)(?:\s+on google)?$/))) {
    safeNavigate(`https://www.google.com/search?q=${encodeURIComponent(match[1])}`, `Google search for ${match[1]}`); return true;
  }
  if ((match = text.match(/^(?:search|find)\s+(.+?)\s+on youtube$/)) ||
      (match = text.match(/^youtube search\s+(.+)$/))) {
    safeNavigate(`https://www.youtube.com/results?search_query=${encodeURIComponent(match[1])}`, `YouTube search for ${match[1]}`); return true;
  }
  if ((match = text.match(/^open\s+(.+)$/)) || (match = text.match(/^go to\s+(.+)$/))) {
    const target = match[1].trim();
    const sites = {
      youtube: "https://www.youtube.com",
      google: "https://www.google.com",
      whatsapp: "https://web.whatsapp.com",
      gmail: "https://mail.google.com",
      facebook: "https://www.facebook.com",
      instagram: "https://www.instagram.com",
      wikipedia: "https://www.wikipedia.org",
      github: "https://github.com",
      discord: "https://discord.com/app",
      roblox: "https://www.roblox.com",
      chatgpt: "https://chatgpt.com",
      maps: "https://maps.google.com"
    };
    if (sites[target]) { safeNavigate(sites[target], target); return true; }
    const domain = target.replace(/^https?:\/\//, "").replace(/\s+/g, "");
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(domain)) {
      safeNavigate(`https://${domain}`, domain); return true;
    }
    addMessage("assistant", `I don't have a shortcut for ${target}. Try “search ${target} on Google”.`);
    speak(`I don't have a shortcut for ${target}.`);
    return true;
  }
  if (/^(start camera|turn on camera|open camera)$/.test(text)) { startCamera(); return true; }
  if (/^(take a picture|capture image|scan this)$/.test(text)) { captureAndAsk(); return true; }
  if (/^(what can you do|help|show commands)$/.test(text)) {
    const help = "I can open popular websites, search Google or YouTube, scroll, go back or forward, refresh, start the camera, and answer questions. Try: “Open YouTube” or “Search Minecraft on YouTube”.";
    addMessage("assistant", help); speak(help); return true;
  }
  return false;
}

function startListening() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    toast("Speech recognition is not supported here. Try Google Chrome.");
    voiceHint.textContent = "Voice recognition unavailable in this browser";
    return;
  }
  if (listening) { stopListening(); return; }
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => {
    listening = true;
    assistantPanel.classList.add("listening");
    micText.textContent = "LISTENING… TAP TO STOP";
    orbLabel.textContent = "LISTENING";
    voiceHint.textContent = "I'm listening. Speak now.";
    setStatus("VOICE ACTIVE");
  };
  recognition.onresult = (event) => {
    let finalText = "";
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
      else interim += event.results[i][0].transcript;
    }
    transcriptText.textContent = finalText || interim || "Listening…";
    if (finalText.trim()) handleSpokenText(finalText.trim());
  };
  recognition.onerror = (event) => {
    const messages = {
      "not-allowed": "Microphone permission was denied. Allow microphone access.",
      "service-not-allowed": "Speech service is blocked by this browser.",
      "no-speech": "I didn't hear anything. Please try again.",
      "network": "Speech recognition needs an internet connection."
    };
    toast(messages[event.error] || `Voice error: ${event.error}`);
  };
  recognition.onend = () => stopListening();
  try { recognition.start(); }
  catch { toast("Voice recognition is already starting. Please wait."); }
}
function stopListening() {
  listening = false;
  assistantPanel.classList.remove("listening");
  micText.textContent = "TAP TO SPEAK";
  orbLabel.textContent = "STANDBY";
  voiceHint.textContent = "Press the button and say a command";
  setStatus("SYSTEM READY");
  if (recognition) {
    const current = recognition;
    recognition = null;
    try { current.stop(); } catch {}
  }
}
function handleSpokenText(text) {
  transcriptText.textContent = text;
  addMessage("user", text);
  if (!executeCommand(text)) askAI(text);
}

async function askAI(message, image = null) {
  addMessage("assistant", "Thinking…");
  const thinkingBubble = messages.lastElementChild?.querySelector(".bubble span:last-child");
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, image, history: chatHistory })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "AI request failed");
    if (thinkingBubble) thinkingBubble.textContent = data.answer;
    chatHistory.push({ role: "user", text: message || "Describe this image." });
    chatHistory.push({ role: "model", text: data.answer });
    chatHistory = chatHistory.slice(-10);
    speak(data.answer);
  } catch (error) {
    if (thinkingBubble) thinkingBubble.textContent = error.message;
    toast(error.message);
  }
}
$("chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;
  chatInput.value = "";
  addMessage("user", message);
  if (!executeCommand(message)) askAI(message);
});
micBtn.addEventListener("click", startListening);
$("clearChat").addEventListener("click", () => {
  chatHistory = [];
  messages.replaceChildren();
  addMessage("assistant", "Conversation cleared. What would you like to do?");
});
document.querySelectorAll(".command").forEach(button => {
  button.addEventListener("click", () => {
    const command = button.dataset.command;
    addMessage("user", command);
    if (!executeCommand(command)) askAI(command);
  });
});

async function startCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
    $("cameraVideo").srcObject = null;
    $("cameraView").classList.remove("active");
    $("cameraBtn").textContent = "START CAMERA";
    $("captureBtn").disabled = true;
    $("cameraStatus").textContent = "OFFLINE";
    $("cameraStatus").classList.remove("active");
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    $("cameraVideo").srcObject = cameraStream;
    $("cameraView").classList.add("active");
    $("cameraBtn").textContent = "STOP CAMERA";
    $("captureBtn").disabled = false;
    $("cameraStatus").textContent = "CAMERA ACTIVE";
    $("cameraStatus").classList.add("active");
  } catch (error) {
    toast("Camera unavailable. Allow camera permission and use HTTPS or localhost.");
  }
}
$("cameraBtn").addEventListener("click", startCamera);

async function captureAndAsk() {
  const video = $("cameraVideo");
  if (!cameraStream || !video.videoWidth) { toast("Start the camera first."); return; }
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1280 / video.videoWidth);
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  addMessage("user", "What can you identify in this camera image? Tell me what you can see.");
  await askAI("Describe the visible objects and answer what can reasonably be inferred. Mention uncertainty.", {
    mimeType: "image/jpeg",
    data: dataUrl
  });
}
$("captureBtn").addEventListener("click", captureAndAsk);

$("settingsBtn").addEventListener("click", () => $("settingsDialog").showModal());
$("speakToggle").addEventListener("change", e => { speakResponses = e.target.checked; if (!speakResponses) window.speechSynthesis?.cancel(); });
$("confirmToggle").addEventListener("change", e => { confirmNavigation = e.target.checked; });

function updateClock() {
  $("clock").textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date());
}
updateClock();
setInterval(updateClock, 1000);

fetch("/api/health").then(r => r.json()).then(data => {
  if (!data.configured) {
    setStatus("AI KEY REQUIRED");
    toast("Add your Gemini API key in .env to enable AI chat and camera analysis.");
  }
}).catch(() => setStatus("SERVER CHECK FAILED"));

if (!navigator.mediaDevices?.getUserMedia) {
  $("cameraBtn").disabled = true;
  $("cameraBtn").textContent = "CAMERA NOT SUPPORTED";
}
