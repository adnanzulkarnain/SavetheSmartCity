// ==========================================================================
// CORE GAME ENGINE & SIMULATIONS FOR SAVE THE SMART CITY
// ==========================================================================

// Global state variables
let gameState = {
  teamName: "",
  schoolName: "",
  role: "security", // "security" or "programmer"
  score: 1000,
  timeElapsed: 0,
  errorCount: 0,
  timerInterval: null,
  muted: false,
  isGameOver: false,
  activeMissionIndex: 0,
  missions: [
    { name: "Traffic Control", status: "error", key: "GREEN", solved: false },
    { name: "Parking System", status: "error", key: "PARKING", solved: false },
    { name: "CCTV Monitoring", status: "error", key: "SECURITY", solved: false }
  ],
  audioCtx: null
};

// CCTV state values
let cctvActiveChannel = 1;
let cctvFilters = {
  contrast: 20,
  brightness: 20,
  zoom: 10
};
let cctvAnimationId = null;

// Simulator canvas states
let simTrafficState = { animationId: null, carX: 40, lightColor: "green", carSpeed: 0, showGO: false };
let simParkingState = { animationId: null, carsEntering: 0, spaces: [], slotsText: "25", slotsColor: "#ff453a" };
let simAirState = { animationId: null, aqiValue: 180, needleAngle: 0, alertActive: false, pulseAlpha: 0 };

// Callback storage for custom confirmation modals
let confirmCallback = null;

// Preload CCTV images for high-fidelity assets
const cctvImages = {
  ch1: new Image(),
  ch2: new Image(),
  ch3: new Image(),
  ch4: new Image()
};
cctvImages.ch1.src = "assets/cctv_balaikota.png";
cctvImages.ch2.src = "assets/cctv_alunalun.png";
cctvImages.ch3.src = "assets/cctv_ijen.png";
cctvImages.ch4.src = "assets/cctv_arjosari.png";

// Load & initialize
window.addEventListener("load", () => {
  getLeaderboard();
  resetCodeEditors();
});

// ==========================================================================
// AUDIO SYNTHESIZER (WEB AUDIO API)
// ==========================================================================
function initAudio() {
  if (!gameState.audioCtx) {
    gameState.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(type) {
  if (gameState.muted) return;
  initAudio();
  if (gameState.audioCtx.state === 'suspended') {
    gameState.audioCtx.resume();
  }

  const ctx = gameState.audioCtx;
  const time = ctx.currentTime;

  switch(type) {
    case "click": {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, time);
      osc.frequency.exponentialRampToValueAtTime(300, time + 0.08);
      gain.gain.setValueAtTime(0.1, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.08);
      break;
    }
    case "success": {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, time + (idx * 0.07));
        gain.gain.setValueAtTime(0.15, time + (idx * 0.07));
        gain.gain.exponentialRampToValueAtTime(0.01, time + (idx * 0.07) + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time + (idx * 0.07));
        osc.stop(time + (idx * 0.07) + 0.25);
      });
      break;
    }
    case "error": {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(130, time);
      osc.frequency.linearRampToValueAtTime(80, time + 0.25);
      gain.gain.setValueAtTime(0.2, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.25);
      break;
    }
    case "siren": {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(400, time);
      osc.frequency.linearRampToValueAtTime(800, time + 0.3);
      osc.frequency.linearRampToValueAtTime(400, time + 0.6);
      gain.gain.setValueAtTime(0.08, time);
      gain.gain.linearRampToValueAtTime(0.08, time + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.8);
      break;
    }
  }
}

function toggleMute() {
  gameState.muted = !gameState.muted;
  const soundBtn = document.getElementById("sound-btn");
  if (gameState.muted) {
    soundBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
        <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
      </svg>`;
    soundBtn.style.color = "var(--text-muted)";
  } else {
    soundBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
        <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
      </svg>`;
    soundBtn.style.color = "var(--primary-blue)";
    playSound("click");
  }
}

// ==========================================================================
// CUSTOM UI MODALS (REPLACING BROWSER POPUPS)
// ==========================================================================
function showCustomAlert(title, text, badge = "🔔") {
  document.getElementById("alert-title").textContent = title;
  document.getElementById("alert-text").innerHTML = text;
  document.getElementById("alert-badge").textContent = badge;
  document.getElementById("custom-alert").classList.add("active");
}

function closeAlert() {
  playSound("click");
  document.getElementById("custom-alert").classList.remove("active");
}

function showCustomConfirm(text, callbackYes) {
  document.getElementById("confirm-text").textContent = text;
  confirmCallback = callbackYes;
  document.getElementById("custom-confirm").classList.add("active");
}

function closeConfirm() {
  playSound("click");
  document.getElementById("custom-confirm").classList.remove("active");
  confirmCallback = null;
}

// Triggered when user selects yes in custom confirm modal
document.addEventListener("DOMContentLoaded", () => {
  const yesBtn = document.getElementById("confirm-yes-btn");
  if (yesBtn) {
    yesBtn.addEventListener("click", () => {
      playSound("click");
      if (confirmCallback) {
        confirmCallback();
      }
      closeConfirm();
    });
  }
});

// ==========================================================================
// ROLE SELECTION & REGISTRATION FLOW
// ==========================================================================
function selectRole(role) {
  playSound("click");
  gameState.role = role;
  
  document.querySelectorAll(".role-card").forEach(card => card.classList.remove("selected"));
  document.querySelector(`.role-card.${role}`).classList.add("selected");
  
  if (role === "security") {
    document.body.className = "security-mode";
  } else {
    document.body.className = "programmer-mode";
  }
}

function startGame() {
  const teamInput = document.getElementById("team-name");
  const schoolInput = document.getElementById("school-name");
  
  gameState.teamName = teamInput.value.trim();
  gameState.schoolName = schoolInput.value.trim();
  
  if (!gameState.teamName) {
    playSound("error");
    showCustomAlert("Input Error", "Silakan masukkan **Nama Tim** yang seru untuk tim kamu terlebih dahulu!", "⚠️");
    teamInput.focus();
    return;
  }
  if (!gameState.schoolName) {
    playSound("error");
    showCustomAlert("Input Error", "Silakan tulis **Asal Sekolah** kamu terlebih dahulu!", "⚠️");
    schoolInput.focus();
    return;
  }
  
  playSound("success");
  
  // Update HUD
  document.getElementById("hud-team").textContent = `${gameState.teamName} (${gameState.schoolName})`;
  document.getElementById("hud-score").textContent = gameState.score;
  
  // Reset help panel visibility
  closeAllHintPanels();
  
  const roleBadge = document.getElementById("role-indicator-badge");
  const m3Label = document.getElementById("menu-label-m3");
  const nodeM3Txt = document.getElementById("node-cctv-air-txt");
  
  if (gameState.role === "security") {
    roleBadge.textContent = "Cyber Security";
    roleBadge.className = "role-badge sec-badge";
    m3Label.textContent = "CCTV Monitor";
    nodeM3Txt.textContent = "CCTV MONITORING";
    
    // Randomize Security Keys
    const colorsList = ["GREEN", "RED", "BLUE", "AMBER", "ORANGE", "PURPLE", "YELLOW"];
    const randomColor = colorsList[Math.floor(Math.random() * colorsList.length)];
    const shiftVal = Math.floor(Math.random() * 5) + 3; // Shift key between 3 and 7
    const cipherText = caesarEncrypt("THE TRAFFIC PASSWORD IS " + randomColor, shiftVal);
    
    const b64Words = ["PARKING", "VALET", "GARAGE", "TRAFFIC", "SENSOR", "VEHICLE", "SYSTEM", "TRANSIT"];
    const randomB64Key = b64Words[Math.floor(Math.random() * b64Words.length)];
    const b64Payload = btoa(randomB64Key);
    
    const cctvKeys = ["SECURITY", "MONITOR", "CONTROL", "INCIDENT", "CAMERAS", "PROTECT", "FIREWALL", "NETWORK"];
    const randomCctvKey = cctvKeys[Math.floor(Math.random() * cctvKeys.length)];
    
    gameState.missions[0] = { 
      name: "Traffic Control", 
      status: "error", 
      key: randomColor, 
      shiftVal: shiftVal, 
      cipherText: cipherText, 
      solved: false 
    };
    gameState.missions[1] = { 
      name: "Parking System", 
      status: "error", 
      key: randomB64Key, 
      cipherText: b64Payload, 
      solved: false 
    };
    gameState.missions[2] = { 
      name: "CCTV Monitoring", 
      status: "error", 
      key: randomCctvKey, 
      solved: false 
    };
    
    // Inject dynamic texts into index.html
    document.getElementById("qr-scanned-raw").textContent = cipherText;
    document.getElementById("caesar-cipher-card").textContent = `"${cipherText}"`;
    document.getElementById("caesar-preview").textContent = cipherText;
    document.getElementById("caesar-shift").value = 0;
    document.getElementById("caesar-shift-val").textContent = "0";
    
    document.getElementById("b64-payload-text").textContent = b64Payload;
    const hintB64 = document.getElementById("hint-b64-payload");
    if (hintB64) {
      hintB64.textContent = b64Payload;
    }
    
    // Clear recovery input fields
    document.getElementById("sec-key-1").value = "";
    document.getElementById("sec-key-2").value = "";
    document.getElementById("sec-key-3").value = "";
  } else {
    roleBadge.textContent = "Software Engineer";
    roleBadge.className = "role-badge prog-badge";
    m3Label.textContent = "Air Monitor";
    nodeM3Txt.textContent = "AIR QUALITY MONITOR";
    
    // Randomize Programmer variables
    const progColors = ["GREEN", "BLUE", "CYAN", "EMERALD", "MINT"];
    const targetColor = progColors[Math.floor(Math.random() * progColors.length)];
    const availableSlots = Math.floor(Math.random() * 20) + 20; // 20 to 39
    const carsEntering = Math.floor(Math.random() * 8) + 3; // 3 to 10
    const aqiVal = Math.floor(Math.random() * 60) + 160; // 160 to 219
    const thresholdVal = Math.floor(Math.random() * 40) + 110; // 110 to 149
    
    gameState.missions[0] = { 
      name: "Traffic Control", 
      status: "error", 
      targetColor: targetColor, 
      solved: false 
    };
    gameState.missions[1] = { 
      name: "Parking System", 
      status: "error", 
      available_slots: availableSlots, 
      cars_entering: carsEntering, 
      solved: false 
    };
    gameState.missions[2] = { 
      name: "Air Quality Monitor", 
      status: "error", 
      aqi: aqiVal, 
      threshold: thresholdVal, 
      solved: false 
    };
    
    // Inject dynamic texts into index.html descriptions
    const desc1 = document.querySelector("#prog-mission-1 .mission-desc");
    if (desc1) {
      desc1.innerHTML = `Logika lampu lalu lintas bermasalah. Lampu ${targetColor.toLowerCase()} menyala (<code>"${targetColor}"</code>), namun program malah memerintahkan kendaraan berhenti (<code>print("STOP")</code>). Perbaiki bug ini di editor agar kendaraan berjalan!`;
    }
    
    const desc3 = document.querySelector("#prog-mission-3 .mission-desc");
    if (desc3) {
      desc3.innerHTML = `Logika alarm udara terbalik! Alarm polusi (<code>ALERT</code>) tidak aktif padahal tingkat polusi udara Malang membahayakan (<code>AQI = ${aqiVal}</code>). Perbaiki operator perbandingan kondisional pada baris ke-2 (ambang batas bahaya: <code>${thresholdVal}</code>).`;
    }
    
    // Reset code editors with randomized values
    resetCodeEditors();
    
    // Clear console logs
    for (let i = 1; i <= 3; i++) {
      const consoleDiv = document.getElementById(`ide-console-${i}`);
      if (consoleDiv) {
        if (i === 1) consoleDiv.innerHTML = `<div class="ide-console-line">[SISTEM] Siap diuji. Perbaiki perintah print() di baris ke-3.</div>`;
        if (i === 2) consoleDiv.innerHTML = `<div class="ide-console-line">[SISTEM] Siap diuji. Perbaiki rumus matematika di baris ke-3.</div>`;
        if (i === 3) consoleDiv.innerHTML = `<div class="ide-console-line">[SISTEM] Siap diuji. Perbaiki perbandingan logika pada baris ke-2.</div>`;
      }
    }
  }
  
  updateSidebarUI();
  
  // Transition Screens
  document.getElementById("intro-screen").classList.remove("active");
  document.getElementById("game-screen").classList.add("active");
  
  // Start Timer & Reset values
  gameState.timeElapsed = 0;
  gameState.errorCount = 0;
  gameState.score = 1000;
  clearInterval(gameState.timerInterval);
  gameState.timerInterval = setInterval(updateTimer, 1000);
  
  loadDefaultView();
}

function updateTimer() {
  gameState.timeElapsed++;
  
  const minutes = Math.floor(gameState.timeElapsed / 60);
  const seconds = gameState.timeElapsed % 60;
  document.getElementById("hud-timer").textContent = 
    `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
  if (gameState.timeElapsed % 2 === 0 && gameState.score > 100) {
    gameState.score = Math.max(100, gameState.score - 1);
    document.getElementById("hud-score").textContent = gameState.score;
  }
}

function loadDefaultView() {
  document.getElementById("mission-default").classList.add("active");
  document.querySelectorAll(".mission-view").forEach(view => view.classList.remove("active"));
  document.querySelectorAll(".sidebar-menu .menu-item").forEach(item => item.classList.remove("active"));
  document.getElementById("display-title").textContent = "Ops Center Dashboard";
  
  updateMapNodes();
}

function updateMapNodes() {
  const trafficNode = document.getElementById("node-traffic");
  const parkingNode = document.getElementById("node-parking");
  const cctvNode = document.getElementById("node-cctv-air");
  
  const m1Color = gameState.missions[0].status === "ok" ? "#30d158" : "#ff453a";
  const m2Color = gameState.missions[1].status === "ok" ? "#30d158" : "#ff453a";
  const m3Color = gameState.missions[2].status === "ok" ? "#30d158" : "#ff453a";
  
  trafficNode.setAttribute("fill", m1Color);
  parkingNode.setAttribute("fill", m2Color);
  cctvNode.setAttribute("fill", m3Color);
  
  const allOk = gameState.missions.every(m => m.status === "ok");
  const subStatus = document.getElementById("display-subtitle-status");
  if (allOk) {
    subStatus.className = "status-indicator ok";
    subStatus.querySelector("span").textContent = "SEMUA SISTEM OK";
  } else {
    subStatus.className = "status-indicator error";
    subStatus.querySelector("span").textContent = "BEBERAPA SISTEM KOTA RUSAK";
  }
}

// ==========================================================================
// MISSION NAVIGATION, PROGRESS & HELPER ACCORDIONS
// ==========================================================================
function loadMission(index) {
  playSound("click");
  
  gameState.activeMissionIndex = index;
  document.getElementById("mission-default").classList.remove("active");
  
  // Close any active hints
  closeAllHintPanels();
  
  // Update sidebar active state
  const menuItems = document.querySelectorAll(".sidebar-menu .menu-item");
  menuItems.forEach((item, idx) => {
    if (idx === index) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
  
  // Update Display Header Title
  const displayTitle = document.getElementById("display-title");
  displayTitle.textContent = `${gameState.missions[index].name} System`;
  
  // Clean all views
  document.querySelectorAll(".mission-view").forEach(view => view.classList.remove("active"));
  
  // Stop existing animation loops
  cancelAnimationFrame(simTrafficState.animationId);
  cancelAnimationFrame(simParkingState.animationId);
  cancelAnimationFrame(simAirState.animationId);
  cancelAnimationFrame(cctvAnimationId);
  
  if (gameState.role === "security") {
    const secView = document.getElementById(`sec-mission-${index + 1}`);
    secView.classList.add("active");
    
    if (index === 0) {
      renderCaesarQR();
    } else if (index === 2) {
      startCCTVFeeds();
    }
  } else {
    const progView = document.getElementById(`prog-mission-${index + 1}`);
    progView.classList.add("active");
    
    // Set editable editor states and highlights
    updateLineHighlightUI(index + 1, gameState.missions[index].solved);
    
    if (index === 0) {
      startTrafficSimulation();
    } else if (index === 1) {
      startParkingSimulation();
    } else if (index === 2) {
      startAirSimulation();
    }
  }
}

function updateSidebarUI() {
  gameState.missions.forEach((mission, idx) => {
    const statusDiv = document.getElementById(`status-m${idx + 1}`);
    const statusTxt = statusDiv.querySelector(".status-txt");
    
    if (mission.status === "ok") {
      statusDiv.className = "status-indicator ok";
      statusTxt.textContent = "OK";
    } else {
      statusDiv.className = "status-indicator error";
      statusTxt.textContent = "ERROR";
    }
  });
  
  updateMapNodes();
  updateProgressBar();
}

// Calculate and update progress bar state
function updateProgressBar() {
  const solvedCount = gameState.missions.filter(m => m.solved).length;
  const progressText = document.getElementById("hud-progress-text");
  const progressFill = document.getElementById("hud-progress-fill");
  
  progressText.textContent = `${solvedCount} / 3`;
  progressFill.style.width = `${(solvedCount / 3) * 100}%`;
}

// Toggle hint accordion boxes (slide down/up)
function toggleHintPanel(index) {
  playSound("click");
  const panel = document.getElementById(`hint-content-${index}`);
  if (panel) {
    panel.classList.toggle("active");
  }
}

function closeAllHintPanels() {
  document.querySelectorAll(".hint-content").forEach(c => c.classList.remove("active"));
  document.querySelectorAll(".accordion-standalone").forEach(c => c.classList.remove("active"));
}

// Update the code editor warning highlight line visual
function updateLineHighlightUI(missionNum, resolved) {
  const view = document.getElementById(`prog-mission-${missionNum}`);
  const highlightBar = view.querySelector(".ide-line-highlight");
  if (highlightBar) {
    if (resolved) {
      highlightBar.className = "ide-line-highlight resolved";
      highlightBar.textContent = "Baris Diperbaiki! 🟢";
    } else {
      highlightBar.className = "ide-line-highlight";
      highlightBar.textContent = "Baris Bermasalah! ⚠️";
    }
  }
}

// Helper to reset line highlights if students edit code
function onCodeEditorInput(missionNum) {
  updateLineHighlightUI(missionNum, false);
}

// ==========================================================================
// CHALLENGE 1: CYBER SECURITY ANALYST LOGIC
// ==========================================================================

// --- Security Mission 1: Caesar QR ---
function caesarEncrypt(text, shift) {
  let cipher = "";
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char >= 'A' && char <= 'Z') {
      let code = char.charCodeAt(0) - 65;
      let newCode = (code + shift) % 26;
      cipher += String.fromCharCode(newCode + 65);
    } else {
      cipher += char;
    }
  }
  return cipher;
}

let qrCodeInstance = null;
function renderCaesarQR() {
  const container = document.getElementById("qr-container");
  if (!container) return;
  
  container.innerHTML = "";
  
  const textVal = (gameState.missions[0] && gameState.missions[0].cipherText) || "WKH WUDIILF SDVVZRUG LV JUHHQ";
  qrCodeInstance = new QRCode(container, {
    text: textVal,
    width: 120,
    height: 120,
    colorDark : "#000000",
    colorLight : "#ffffff",
    correctLevel : QRCode.CorrectLevel.M
  });
  
  // Safe fallback to prevent SecurityError under file:/// protocol in browsers
  if (qrCodeInstance._oDrawing && typeof qrCodeInstance._oDrawing.makeImage === "function") {
    const originalMakeImage = qrCodeInstance._oDrawing.makeImage;
    qrCodeInstance._oDrawing.makeImage = function() {
      try {
        originalMakeImage.call(this);
      } catch (e) {
        console.warn("QR image export failed (likely running from file:///), displaying raw canvas:", e);
        if (this._elCanvas) this._elCanvas.style.display = "block";
        if (this._elImage) this._elImage.style.display = "none";
      }
    };
    // Call custom makeImage to apply fallback immediately if needed
    qrCodeInstance._oDrawing.makeImage();
  }
}

function drawQRMarker(ctx, x, y, size) {}

function updateCaesarShift() {
  const shiftInput = document.getElementById("caesar-shift");
  const shiftValSpan = document.getElementById("caesar-shift-val");
  const previewBox = document.getElementById("caesar-preview");
  
  const shift = parseInt(shiftInput.value);
  shiftValSpan.textContent = shift;
  
  const original = (gameState.missions[0] && gameState.missions[0].cipherText) || "WKH WUDIILF SDVVZRUG LV JUHHQ";
  let decoded = "";
  
  for (let i = 0; i < original.length; i++) {
    const char = original[i];
    if (char >= 'A' && char <= 'Z') {
      let code = char.charCodeAt(0) - 65;
      let newCode = (code - shift + 26) % 26;
      decoded += String.fromCharCode(newCode + 65);
    } else {
      decoded += char;
    }
  }
  
  previewBox.textContent = decoded;
  playSound("click");
}

// --- Security Mission 2: Base64 decoder ---
function runBase64Sandbox() {
  const input = document.getElementById("b64-sandbox-input").value.trim();
  const output = document.getElementById("b64-sandbox-output");
  
  if (!input) {
    output.textContent = "Hasil Decode: (Menunggu input teks...)";
    output.style.color = "var(--text-muted)";
    return;
  }
  
  try {
    const decoded = atob(input);
    output.textContent = `Hasil Decode: ${decoded}`;
    output.style.color = "var(--neon-green)";
  } catch (e) {
    output.textContent = "Error: String Base64 tidak valid!";
    output.style.color = "var(--neon-red)";
  }
}

function copyPayloadText() {
  const cipher = (gameState.missions[1] && gameState.missions[1].cipherText) || "UEFSS0lORw==";
  navigator.clipboard.writeText(cipher);
  playSound("success");
  showCustomAlert("Payload Disalin", `String Base64 **${cipher}** berhasil disalin ke clipboard! Tempel langsung di kotak decoder.`, "📋");
}

// --- Security Mission 3: CCTV tuning ---
function selectCCTVChannel(channel) {
  playSound("click");
  cctvActiveChannel = channel;
  
  document.querySelectorAll(".cctv-channel").forEach((card, idx) => {
    if (idx + 1 === channel) {
      card.classList.add("active");
    } else {
      card.classList.remove("active");
    }
  });
  
  const panelHeader = document.querySelector("#sec-mission-3 .workspace-right .panel-header");
  panelHeader.textContent = `Penyaring Frekuensi Analog (CH 0${channel})`;
}

function startCCTVFeeds() {
  const ch1 = document.getElementById("cctv-ch1");
  const ch2 = document.getElementById("cctv-ch2");
  const ch3 = document.getElementById("cctv-ch3");
  const ch4 = document.getElementById("cctv-ch4");
  
  const ctxs = [
    ch1.getContext("2d"),
    ch2.getContext("2d"),
    ch3.getContext("2d"),
    ch4.getContext("2d")
  ];
  
  let frame = 0;
  
  function draw() {
    frame++;
    ctxs.forEach((ctx, idx) => {
      const w = ctx.canvas.width = ctx.canvas.parentElement.clientWidth;
      const h = ctx.canvas.height = ctx.canvas.parentElement.clientHeight;
      const chNum = idx + 1;
      
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, w, h);
      
      if (chNum === 1) {
        if (cctvImages.ch1.complete && cctvImages.ch1.naturalWidth !== 0) {
          ctx.drawImage(cctvImages.ch1, 0, 0, w, h);
        } else {
          ctx.fillStyle = "#111";
          ctx.fillRect(0, 0, w, h);
        }
        // Red recording dot
        if (Math.floor(frame / 30) % 2 === 0) {
          ctx.fillStyle = "#ff453a";
          ctx.beginPath();
          ctx.arc(15, 15, 3, 0, Math.PI*2);
          ctx.fill();
        }
      } 
      else if (chNum === 2) {
        if (cctvImages.ch2.complete && cctvImages.ch2.naturalWidth !== 0) {
          ctx.drawImage(cctvImages.ch2, 0, 0, w, h);
        } else {
          ctx.fillStyle = "#111";
          ctx.fillRect(0, 0, w, h);
        }
        // Red recording dot
        if (Math.floor(frame / 30) % 2 === 0) {
          ctx.fillStyle = "#ff453a";
          ctx.beginPath();
          ctx.arc(15, 15, 3, 0, Math.PI*2);
          ctx.fill();
        }
      } 
      else if (chNum === 3) {
        const diffCont = Math.abs(cctvFilters.contrast - 80);
        const diffBright = Math.abs(cctvFilters.brightness - 60);
        const diffZoom = Math.abs(cctvFilters.zoom - 30);
        const totalError = (diffCont + diffBright + diffZoom) / 3;
        
        ctx.save();
        
        // Dynamic zoom and pan centering on the signboard coordinates (0.81, 0.41)
        const scale = 1.0 + (cctvFilters.zoom - 10) / 10; // scale ranges from 1.0 (zoom=10) to 4.0 (zoom=40)
        const t = (scale - 1.0) / (4.0 - 1.0); // t ranges from 0.0 (scale=1.0) to 1.0 (scale=4.0)
        const pivotX = w * 0.81;
        const pivotY = h * 0.41;
        const currentPivotX = (w / 2) * (1 - t) + pivotX * t;
        const currentPivotY = (h / 2) * (1 - t) + pivotY * t;
        
        ctx.translate(w / 2, h / 2);
        ctx.scale(scale, scale);
        ctx.translate(-currentPivotX, -currentPivotY);
        
        if (cctvImages.ch3.complete && cctvImages.ch3.naturalWidth !== 0) {
          ctx.drawImage(cctvImages.ch3, 0, 0, w, h);
        } else {
          ctx.fillStyle = "#111";
          ctx.fillRect(0, 0, w, h);
        }
        
        // Draw the recovery key card inside the sign board
        const placardX = w * 0.70;
        const placardY = h * 0.355;
        const placardW = w * 0.22;
        const placardH = h * 0.115;
        
        ctx.fillStyle = "rgba(4, 9, 5, 0.95)"; // Dark green theme card backdrop
        ctx.fillRect(placardX, placardY, placardW, placardH);
        ctx.strokeStyle = "rgba(0, 255, 102, 0.85)"; // Green glowing outline
        ctx.lineWidth = 1;
        ctx.strokeRect(placardX, placardY, placardW, placardH);
        
        // Draw text matching the target recovery key
        ctx.fillStyle = "#ffffff";
        ctx.font = `bold ${Math.max(5, w * 0.016)}px monospace`;
        ctx.textAlign = "center";
        ctx.fillText("CCTV-KEY:", placardX + placardW / 2, placardY + placardH / 2 - 2);
        ctx.fillStyle = "rgba(0, 255, 102, 0.95)";
        ctx.font = `bold ${Math.max(6, w * 0.024)}px monospace`;
        const textKey = (gameState.missions[2] && gameState.missions[2].key) || "SECURITY";
        ctx.fillText(textKey, placardX + placardW / 2, placardY + placardH / 2 + 5);
        
        ctx.restore();
        
        // Overlay analog signal noise (static)
        const noiseDensity = Math.min(1.0, totalError / 15);
        if (noiseDensity > 0.05) {
          try {
            const imgData = ctx.getImageData(0, 0, w, h);
            const data = imgData.data;
            for (let i = 0; i < data.length; i += 4) {
              if (Math.random() < noiseDensity) {
                const grey = Math.random() * 255;
                data[i] = grey;
                data[i+1] = grey;
                data[i+2] = grey;
              }
            }
            ctx.putImageData(imgData, 0, 0);
          } catch (e) {
            // Safe fallback under file:/// protocol (CORS restriction on getImageData)
            // Draw random white/grey dots directly onto the canvas to simulate static
            ctx.fillStyle = "rgba(220, 220, 220, 0.4)";
            const dotCount = Math.floor(w * h * noiseDensity * 0.02);
            for (let i = 0; i < dotCount; i++) {
              const rx = Math.random() * w;
              const ry = Math.random() * h;
              const rSize = Math.random() * 1.5 + 0.5;
              ctx.fillRect(rx, ry, rSize, rSize);
            }
          }
        }
        
        // Red horizontal scanline
        ctx.strokeStyle = "rgba(255, 69, 58, 0.3)";
        ctx.lineWidth = 1;
        const lineY = (frame * 1.5) % h;
        ctx.beginPath();
        ctx.moveTo(0, lineY);
        ctx.lineTo(w, lineY);
        ctx.stroke();
      } 
      else if (chNum === 4) {
        if (cctvImages.ch4.complete && cctvImages.ch4.naturalWidth !== 0) {
          ctx.drawImage(cctvImages.ch4, 0, 0, w, h);
        } else {
          ctx.fillStyle = "#111";
          ctx.fillRect(0, 0, w, h);
        }
        // Red recording dot
        if (Math.floor(frame / 30) % 2 === 0) {
          ctx.fillStyle = "#ff453a";
          ctx.beginPath();
          ctx.arc(15, 15, 3, 0, Math.PI*2);
          ctx.fill();
        }
      }
      
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = "7px monospace";
      ctx.textAlign = "right";
      const now = new Date();
      ctx.fillText(now.toLocaleTimeString(), w - 5, 12);
    });
    
    cctvAnimationId = requestAnimationFrame(draw);
  }
  
  draw();
}

function updateCCTVFilters() {
  const contrastInput = document.getElementById("cctv-contrast-slider");
  const brightnessInput = document.getElementById("cctv-brightness-slider");
  const zoomInput = document.getElementById("cctv-zoom-slider");
  
  cctvFilters.contrast = parseInt(contrastInput.value);
  cctvFilters.brightness = parseInt(brightnessInput.value);
  cctvFilters.zoom = parseInt(zoomInput.value);
  
  document.getElementById("cctv-contrast-val").textContent = `${cctvFilters.contrast}%`;
  document.getElementById("cctv-brightness-val").textContent = `${cctvFilters.brightness}%`;
  document.getElementById("cctv-zoom-val").textContent = `${(1 + cctvFilters.zoom / 10).toFixed(1)}x`;
  
  playSound("click");
}

// --- Submit Recovery Key (Cyber Security) ---
function submitRecoveryKey(index) {
  const input = document.getElementById(`sec-key-${index + 1}`).value.trim().toUpperCase();
  const mission = gameState.missions[index];
  
  if (!input) {
    playSound("error");
    showCustomAlert("Input Kosong", "Silakan masukkan **Recovery Key** yang kamu dapatkan terlebih dahulu!", "⚠️");
    return;
  }
  
  if (input === mission.key) {
    playSound("success");
    mission.status = "ok";
    mission.solved = true;
    updateSidebarUI();
    showCustomAlert("Berhasil Memulihkan!", `Layanan **${mission.name}** berhasil diaktifkan kembali! Kerja bagus!`, "🟢");
    
    checkGameCompletion();
  } else {
    playSound("error");
    gameState.errorCount++;
    gameState.score = Math.max(100, gameState.score - 50);
    document.getElementById("hud-score").textContent = gameState.score;
    showCustomAlert("Kunci Salah", "Kunci pemulihan salah! Periksa kembali pergeseran cipher, decoder, atau frekuensi CCTV kamu.", "❌");
  }
}

// ==========================================================================
// CHALLENGE 2: SOFTWARE ENGINEER LOGIC & SIMULATORS
// ==========================================================================

function resetCodeEditors() {
  const area1 = document.getElementById("prog-code-1");
  const area2 = document.getElementById("prog-code-2");
  const area3 = document.getElementById("prog-code-3");
  
  const m1 = gameState.missions[0];
  const m2 = gameState.missions[1];
  const m3 = gameState.missions[2];
  
  const color = (m1 && m1.targetColor) || "GREEN";
  const slots = (m2 && m2.available_slots) || 20;
  const cars = (m2 && m2.cars_entering) || 5;
  const aqi = (m3 && m3.aqi) || 180;
  const threshold = (m3 && m3.threshold) || 150;
  
  if (area1) {
    area1.value = `traffic_light = "${color}"\nif traffic_light == "${color}":\n    print("STOP")`;
  }
  if (area2) {
    area2.value = `available_slots = ${slots}\ncars_entering = ${cars}\nremaining = available_slots + cars_entering`;
  }
  if (area3) {
    area3.value = `aqi = ${aqi}\nif aqi < ${threshold}:\n    print("ALERT")`;
  }
}

// --- Programmer Mission 1: Traffic Control Simulator ---
function startTrafficSimulation() {
  const canvas = document.getElementById("sim-traffic-canvas");
  const ctx = canvas.getContext("2d");
  
  simTrafficState.carX = 40;
  simTrafficState.carSpeed = 0;
  simTrafficState.lightColor = "red";
  
  function draw() {
    const w = canvas.width = canvas.parentElement.clientWidth;
    const h = canvas.height = canvas.parentElement.clientHeight;
    
    ctx.fillStyle = "#111216";
    ctx.fillRect(0, 0, w, h);
    
    ctx.fillStyle = "#2c2c2e";
    ctx.fillRect(0, h/2 - 25, w, 50);
    
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, h/2);
    ctx.lineTo(w, h/2);
    ctx.stroke();
    ctx.setLineDash([]);
    
    ctx.strokeStyle = "#ff453a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.45, h/2 - 25);
    ctx.lineTo(w * 0.45, h/2 + 25);
    ctx.stroke();
    
    ctx.fillStyle = "#555";
    ctx.fillRect(w * 0.48, h/2 - 50, 4, 25);
    ctx.fillStyle = "#111";
    ctx.fillRect(w * 0.48 - 6, h/2 - 70, 16, 22);
    
    const activeColor = simTrafficState.lightColor;
    
    ctx.fillStyle = activeColor === "red" ? "#ff453a" : "#3a1010";
    ctx.beginPath();
    ctx.arc(w * 0.48 + 2, h/2 - 64, 4, 0, Math.PI*2);
    ctx.fill();
    if (activeColor === "red") {
      ctx.fillStyle = "rgba(255, 69, 58, 0.35)";
      ctx.beginPath();
      ctx.arc(w * 0.48 + 2, h/2 - 64, 8, 0, Math.PI*2);
      ctx.fill();
    }
    
    ctx.fillStyle = activeColor === "green" ? "#30d158" : "#052e16";
    ctx.beginPath();
    ctx.arc(w * 0.48 + 2, h/2 - 56, 4, 0, Math.PI*2);
    ctx.fill();
    if (activeColor === "green") {
      ctx.fillStyle = "rgba(48, 209, 88, 0.35)";
      ctx.beginPath();
      ctx.arc(w * 0.48 + 2, h/2 - 56, 8, 0, Math.PI*2);
      ctx.fill();
    }
    
    ctx.fillStyle = "#0a84ff";
    ctx.fillRect(simTrafficState.carX, h/2 - 10, 24, 15);
    ctx.fillStyle = "#111";
    ctx.fillRect(simTrafficState.carX + 3, h/2 - 12, 5, 2);
    ctx.fillRect(simTrafficState.carX + 16, h/2 - 12, 5, 2);
    ctx.fillRect(simTrafficState.carX + 3, h/2 + 5, 5, 2);
    ctx.fillRect(simTrafficState.carX + 16, h/2 + 5, 5, 2);
    
    const stopPoint = w * 0.45 - 28;
    if (activeColor === "red") {
      if (simTrafficState.carX < stopPoint) {
        simTrafficState.carX += 1.5;
      }
    } else if (activeColor === "green" && simTrafficState.showGO) {
      simTrafficState.carX += simTrafficState.carSpeed;
      if (simTrafficState.carSpeed < 3.5) {
        simTrafficState.carSpeed += 0.1;
      }
      if (simTrafficState.carX > w) {
        simTrafficState.carX = -30;
      }
    }
    
    ctx.fillStyle = "white";
    ctx.font = "8px 'Inter', sans-serif";
    ctx.fillText(`Light: ${activeColor.toUpperCase()}`, 10, 18);
    ctx.fillText(`Action: ${simTrafficState.showGO ? "GO (VEHICLE MOVING)" : "STOP (VEHICLE IDLE)"}`, 10, 30);
    
    simTrafficState.animationId = requestAnimationFrame(draw);
  }
  
  draw();
}

// --- Programmer Mission 2: Smart Parking Simulator ---
function startParkingSimulation() {
  const canvas = document.getElementById("sim-parking-canvas");
  const ctx = canvas.getContext("2d");
  
  simParkingState.spaces = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 10; col++) {
      simParkingState.spaces.push({
        row: row,
        col: col,
        occupied: Math.random() > 0.4 ? true : false
      });
    }
  }
  
  const slots = (gameState.missions[1] && gameState.missions[1].available_slots) || 20;
  const cars = (gameState.missions[1] && gameState.missions[1].cars_entering) || 5;
  simParkingState.slotsText = String(slots + cars);
  simParkingState.slotsColor = "#ef4444";
  
  function draw() {
    const w = canvas.width = canvas.parentElement.clientWidth;
    const h = canvas.height = canvas.parentElement.clientHeight;
    
    ctx.fillStyle = "#111216";
    ctx.fillRect(0, 0, w, h);
    
    const slotW = (w - 40) / 10;
    const slotH = 40;
    
    simParkingState.spaces.forEach((slot, idx) => {
      const sx = 20 + slot.col * slotW;
      const sy = h/2 - 50 + slot.row * 60;
      
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.strokeRect(sx + 2, sy + 2, slotW - 4, slotH - 4);
      
      if (slot.occupied) {
        ctx.fillStyle = "rgba(255, 69, 58, 0.25)";
        ctx.fillRect(sx + 5, sy + 5, slotW - 10, slotH - 10);
      } else {
        ctx.fillStyle = "rgba(10, 132, 255, 0.08)";
        ctx.fillRect(sx + 5, sy + 5, slotW - 10, slotH - 10);
      }
    });
    
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(0, 0, w, 40);
    ctx.fillRect(0, h - 30, w, 30);
    
    ctx.fillStyle = "#fff";
    ctx.font = "8px 'Inter', sans-serif";
    ctx.fillText(`Capacity: ${slots} slots`, 15, 23);
    ctx.fillText(`Entering: ${cars} cars`, 140, 23);
    
    ctx.fillStyle = simParkingState.slotsColor;
    ctx.font = "bold 9px 'Inter', sans-serif";
    ctx.fillText(`Calculated Empty Slots: ${simParkingState.slotsText}`, w - 170, 23);
    
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "7px 'Inter', sans-serif";
    ctx.fillText("Sensor API read loop active...", 15, h - 12);
    
    simParkingState.animationId = requestAnimationFrame(draw);
  }
  
  draw();
}

// --- Programmer Mission 3: Air Quality Simulator ---
function startAirSimulation() {
  const canvas = document.getElementById("sim-air-canvas");
  const ctx = canvas.getContext("2d");
  
  simAirState.aqiValue = (gameState.missions[2] && gameState.missions[2].aqi) || 180;
  simAirState.needleAngle = 0;
  simAirState.alertActive = false;
  simAirState.pulseAlpha = 0;
  
  let frame = 0;
  
  function draw() {
    frame++;
    const w = canvas.width = canvas.parentElement.clientWidth;
    const h = canvas.height = canvas.parentElement.clientHeight;
    
    ctx.fillStyle = "#111216";
    ctx.fillRect(0, 0, w, h);
    
    const cx = w / 2;
    const cy = h * 0.75;
    const r = Math.min(w, h) * 0.55;
    
    ctx.strokeStyle = "#2c2c2e";
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 0, false);
    ctx.stroke();
    
    ctx.strokeStyle = "rgba(48, 209, 88, 0.4)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, Math.PI + (50/300)*Math.PI);
    ctx.stroke();
    
    ctx.strokeStyle = "rgba(255, 159, 10, 0.4)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI + (50/300)*Math.PI, Math.PI + (150/300)*Math.PI);
    ctx.stroke();
    
    ctx.strokeStyle = "rgba(255, 69, 58, 0.4)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI + (150/300)*Math.PI, 0);
    ctx.stroke();
    
    const targetAngle = Math.PI + (simAirState.aqiValue / 300) * Math.PI;
    simAirState.needleAngle += (targetAngle - simAirState.needleAngle) * 0.05;
    
    ctx.strokeStyle = "var(--primary-blue)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const nx = cx + Math.cos(simAirState.needleAngle) * (r - 10);
    const ny = cy + Math.sin(simAirState.needleAngle) * (r - 10);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI*2);
    ctx.fill();
    
    ctx.fillStyle = "#fff";
    ctx.font = "bold 15px var(--font-mono)";
    ctx.textAlign = "center";
    ctx.fillText(`${Math.round(simAirState.aqiValue)} AQI`, cx, cy - 25);
    
    ctx.font = "8px 'Inter', sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText("AIR INDEX DANGER LEVEL", cx, cy - 45);
    
    if (simAirState.alertActive) {
      simAirState.pulseAlpha = Math.abs(Math.sin(frame * 0.05)) * 0.2;
      ctx.fillStyle = `rgba(255, 69, 58, ${simAirState.pulseAlpha})`;
      ctx.fillRect(0, 0, w, h);
      
      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 9px 'Inter', sans-serif";
      ctx.fillText("SIREN: ALERT ACTIVATED!", cx, cy + 20);
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
      ctx.font = "bold 9px 'Inter', sans-serif";
      ctx.fillText("SIREN: INACTIVE (STANDBY)", cx, cy + 20);
    }
    
    simAirState.animationId = requestAnimationFrame(draw);
  }
  
  draw();
}

// --- Run Diagnostics / Verify Programmer Code ---
function runDiagnostic(index) {
  const code = document.getElementById(`prog-code-${index + 1}`).value.trim();
  const consoleDiv = document.getElementById(`ide-console-${index + 1}`);
  
  consoleDiv.innerHTML = `<div class="ide-console-line input">&gt; python run_tests.py</div>`;
  
  setTimeout(() => {
    if (index === 0) {
      const cleanCode = code.replace(/\s+/g, "");
      const color = (gameState.missions[0] && gameState.missions[0].targetColor) || "GREEN";
      const hasCorrectPrint = cleanCode.includes('print("GO")') || cleanCode.includes("print('GO')");
      const isGreenCorrect = cleanCode.includes(`traffic_light="${color}"`) || cleanCode.includes(`traffic_light='${color}'`);
      
      if (hasCorrectPrint && isGreenCorrect) {
        playSound("success");
        consoleDiv.innerHTML += `
          <div class="ide-console-line success">Evaluating conditions... traffic_light == "${color}"</div>
          <div class="ide-console-line success">Output: GO</div>
          <div class="ide-console-line success">[TEST PASSED] Vehicle simulation: Proceed.</div>
        `;
        simTrafficState.lightColor = "green";
        simTrafficState.showGO = true;
        simTrafficState.carSpeed = 1.0;
        
        gameState.missions[0].status = "ok";
        gameState.missions[0].solved = true;
        updateSidebarUI();
        updateLineHighlightUI(1, true);
        
        setTimeout(() => checkGameCompletion(), 1500);
      } else {
        playSound("error");
        gameState.errorCount++;
        gameState.score = Math.max(100, gameState.score - 50);
        document.getElementById("hud-score").textContent = gameState.score;
        
        consoleDiv.innerHTML += `
          <div class="ide-console-line error">Evaluating conditions... traffic_light == "${color}"</div>
          <div class="ide-console-line error">Output: STOP</div>
          <div class="ide-console-line error">[TEST FAILED] Error at line 3: Traffic light is ${color.toLowerCase()}, vehicle must not STOP.</div>
        `;
        simTrafficState.lightColor = "green";
        simTrafficState.showGO = false;
        updateLineHighlightUI(1, false);
      }
    } 
    else if (index === 1) {
      const cleanCode = code.replace(/\s+/g, "");
      const slots = (gameState.missions[1] && gameState.missions[1].available_slots) || 20;
      const cars = (gameState.missions[1] && gameState.missions[1].cars_entering) || 5;
      const hasMinusOperator = cleanCode.includes("available_slots-cars_entering") || cleanCode.includes(`${slots}-${cars}`);
      
      if (hasMinusOperator) {
        playSound("success");
        consoleDiv.innerHTML += `
          <div class="ide-console-line success">Executing available_slots = ${slots}</div>
          <div class="ide-console-line success">Executing remaining = ${slots} - ${cars}</div>
          <div class="ide-console-line success">[TEST PASSED] Remaining slot: ${slots - cars}</div>
        `;
        simParkingState.slotsText = `${slots - cars} (OK)`;
        simParkingState.slotsColor = "#30d158";
        simParkingState.spaces.slice(0, cars).forEach(s => s.occupied = true);
        
        gameState.missions[1].status = "ok";
        gameState.missions[1].solved = true;
        updateSidebarUI();
        updateLineHighlightUI(2, true);
        
        setTimeout(() => checkGameCompletion(), 1500);
      } else {
        playSound("error");
        gameState.errorCount++;
        gameState.score = Math.max(100, gameState.score - 50);
        document.getElementById("hud-score").textContent = gameState.score;
        
        consoleDiv.innerHTML += `
          <div class="ide-console-line error">Executing available_slots = ${slots}</div>
          <div class="ide-console-line error">Executing remaining = ${slots} + ${cars}</div>
          <div class="ide-console-line error">[TEST FAILED] Logic Error: calculated remaining slots: ${slots + cars}. Exceeds capacity!</div>
        `;
        simParkingState.slotsText = `${slots + cars} (OVERFLOW)`;
        simParkingState.slotsColor = "#ff453a";
        updateLineHighlightUI(2, false);
      }
    } 
    else if (index === 2) {
      const cleanCode = code.replace(/\s+/g, "");
      const aqi = (gameState.missions[2] && gameState.missions[2].aqi) || 180;
      const threshold = (gameState.missions[2] && gameState.missions[2].threshold) || 150;
      
      const isCorrectCondition = cleanCode.includes(`aqi>${threshold}`) || 
                                 cleanCode.includes(`aqi>=${threshold}`) || 
                                 cleanCode.includes(`${aqi}>${threshold}`) || 
                                 cleanCode.includes(`${aqi}>=${threshold}`);
      
      if (isCorrectCondition) {
        playSound("success");
        consoleDiv.innerHTML += `
          <div class="ide-console-line success">Evaluating condition: ${aqi} &gt; ${threshold}</div>
          <div class="ide-console-line success">Output: ALERT</div>
          <div class="ide-console-line success">[TEST PASSED] Siren triggered: Air Index Hazardous.</div>
        `;
        
        simAirState.alertActive = true;
        document.getElementById("siren").className = "siren-overlay siren-active";
        
        const sirenSoundInterval = setInterval(() => {
          if (!simAirState.alertActive) {
            clearInterval(sirenSoundInterval);
            return;
          }
          playSound("siren");
        }, 1000);
        
        gameState.missions[2].status = "ok";
        gameState.missions[2].solved = true;
        updateSidebarUI();
        updateLineHighlightUI(3, true);
        
        setTimeout(() => {
          document.getElementById("siren").className = "siren-overlay";
          checkGameCompletion();
        }, 2500);
      } else {
        playSound("error");
        gameState.errorCount++;
        gameState.score = Math.max(100, gameState.score - 50);
        document.getElementById("hud-score").textContent = gameState.score;
        
        consoleDiv.innerHTML += `
          <div class="ide-console-line error">Evaluating condition: ${aqi} &lt; ${threshold}</div>
          <div class="ide-console-line error">Condition FALSE. Code block skipped.</div>
          <div class="ide-console-line error">[TEST FAILED] Alert System bypassed. AQI index is dangerous but alert is off.</div>
        `;
        simAirState.alertActive = false;
        updateLineHighlightUI(3, false);
      }
    }
  }, 800);
}

// ==========================================================================
// GAME COMPLETION & RESET
// ==========================================================================
function checkGameCompletion() {
  const allSolved = gameState.missions.every(m => m.solved);
  
  if (allSolved) {
    clearInterval(gameState.timerInterval);
    gameState.isGameOver = true;
    
    simAirState.alertActive = false;
    document.getElementById("siren").className = "siren-overlay";
    
    cancelAnimationFrame(simTrafficState.animationId);
    cancelAnimationFrame(simParkingState.animationId);
    cancelAnimationFrame(simAirState.animationId);
    cancelAnimationFrame(cctvAnimationId);
    
    const finalScore = gameState.score;
    addLeaderboardScore(gameState.teamName, gameState.schoolName, finalScore);
    
    document.getElementById("final-time").textContent = document.getElementById("hud-timer").textContent;
    document.getElementById("final-errors").textContent = gameState.errorCount;
    document.getElementById("final-score").textContent = finalScore;
    
    const flagContainer = document.getElementById("flag-box-container");
    const victoryBanner = document.getElementById("victory-banner");
    
    if (gameState.role === "security") {
      flagContainer.style.display = "block";
      victoryBanner.textContent = "SMART CITY RESTORED";
    } else {
      flagContainer.style.display = "none";
      victoryBanner.textContent = "CITY RESTORED";
    }
    
    displayLeaderboard("leaderboard-rows", gameState.teamName);
    
    setTimeout(() => {
      document.getElementById("game-screen").classList.remove("active");
      document.getElementById("victory-screen").classList.add("active");
      playSound("success");
    }, 1000);
  }
}

function restartToMenu() {
  playSound("click");
  
  gameState.isGameOver = false;
  gameState.score = 1000;
  gameState.timeElapsed = 0;
  gameState.errorCount = 0;
  gameState.missions.forEach(m => {
    m.status = "error";
    m.solved = false;
  });
  
  resetCodeEditors();
  
  document.getElementById("victory-screen").classList.remove("active");
  document.getElementById("intro-screen").classList.add("active");
}

function confirmReset() {
  playSound("click");
  showCustomConfirm("Apakah kamu yakin ingin menyetel ulang (reset) game? Semua kemajuan tim kamu saat ini akan hilang.", () => {
    clearInterval(gameState.timerInterval);
    restartToMenu();
  });
}
