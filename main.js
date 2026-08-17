// main.js
import { startVisualizer, stopVisualizer, captureCanvas } from './visualizer.js';
import { initAudio, fadeAudioIn, fadeAudioOut } from './audio.js';

const PATHS = [
  { name: "Psyche", desc: "Total dissolution. Metamorphosis. Only the image of what it becomes survives." },
  { name: "Ouroboros", desc: "Ecdysis. The shedding. The snake goes blind right before it sees clearly." },
  { name: "Proteus", desc: "Mutability. Never holding a fixed form." },
  { name: "Arachne", desc: "Self-construction. Building structure from one's own body." },
  { name: "Lykos", desc: "Exile. Transformation through leaving the pack." },
  { name: "Skorpios", desc: "Refusal. The rare one that will not change." }
];

function mulberry32(a) {
    return function() {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

document.addEventListener('DOMContentLoaded', () => {
  // UI Elements
  const uiContainer = document.getElementById('ui-container');
  const diagnosisScreen = document.getElementById('diagnosis-screen');
  const typingContainer = document.getElementById('typing-container');
  const visualizerUi = document.getElementById('visualizer-ui');
  const aboutModal = document.getElementById('about-modal');
  
  const seedInput = document.getElementById('seed-input');
  const initBtn = document.getElementById('init-btn');
  const errorMsg = document.getElementById('error-msg');
  
  const aboutBtn = document.getElementById('about-btn');
  const closeAboutBtn = document.getElementById('close-about-btn');
  const closeVisBtn = document.getElementById('close-vis-btn');
  const captureBtn = document.getElementById('capture-btn');
  const currentSeedDisplay = document.getElementById('current-seed-display');
  const canvas = document.getElementById('entropy-canvas');

  // Codex logic
  const pathBtns = document.querySelectorAll('.path-btn');
  const pathDesc = document.getElementById('path-desc');
  pathBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.getAttribute('data-path'));
      pathDesc.innerHTML = `<strong style="color:#fff">${PATHS[idx].name}</strong><br/>${PATHS[idx].desc}`;
      pathDesc.style.animation = 'none';
      void pathDesc.offsetWidth;
      pathDesc.style.animation = 'glitch 0.2s cubic-bezier(.25, .46, .45, .94) both 2';
    });
  });

  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return Math.abs(hash);
  }

  async function typeText(text, element, speed = 30) {
    element.innerHTML = '';
    for (let i = 0; i < text.length; i++) {
      if (text.substring(i, i+4) === '<br>') {
        element.innerHTML += '<br>';
        i += 3;
      } else {
        element.innerHTML += text.charAt(i);
      }
      await new Promise(r => setTimeout(r, speed + Math.random() * 20));
    }
    await new Promise(r => setTimeout(r, 1000));
  }

  async function initiateVisualizer() {
    const seedText = seedInput.value.trim();
    if (seedText.length < 5) {
      errorMsg.classList.remove('hidden');
      return;
    }
    errorMsg.classList.add('hidden');

    const numericSeed = hashString(seedText);
    const prng = mulberry32(numericSeed);
    
    let pathIndex = 0;
    const roll = prng();
    if (roll > 0.995) {
      pathIndex = 5;
    } else {
      pathIndex = Math.floor(prng() * 5);
    }

    const assignedPath = PATHS[pathIndex];

    uiContainer.classList.remove('visible');
    uiContainer.classList.add('hidden');
    
    diagnosisScreen.classList.remove('hidden');
    diagnosisScreen.classList.add('visible');

    const diagnosisMsg = `> ANALYZING SEED: ${seedText}<br>> CALCULATING ENTROPY...<br>> ΔS > 0 CONFIRMED.<br><br>> FATE ALIGNED:<br>> PATH OF ${assignedPath.name.toUpperCase()}<br>> ${assignedPath.desc}<br><br>> INITIALIZING LARVAL STATE...`;
    
    await typeText(diagnosisMsg, typingContainer, 30);

    diagnosisScreen.classList.remove('visible');
    diagnosisScreen.classList.add('hidden');

    visualizerUi.classList.remove('hidden');
    visualizerUi.classList.add('visible');
    
    currentSeedDisplay.textContent = `SEED: ${seedText.substring(0,6)}...${seedText.substring(seedText.length-4)} // [ ${assignedPath.name.toUpperCase()} ]`;

    initAudio(numericSeed);
    fadeAudioIn();
    startVisualizer(canvas, numericSeed);
  }

  initBtn.addEventListener('click', initiateVisualizer);
  seedInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') initiateVisualizer();
  });

  closeVisBtn.addEventListener('click', () => {
    visualizerUi.classList.remove('visible');
    visualizerUi.classList.add('hidden');
    
    uiContainer.classList.remove('hidden');
    uiContainer.classList.add('visible');
    
    fadeAudioOut();
    stopVisualizer();
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });

  aboutBtn.addEventListener('click', () => {
    aboutModal.classList.remove('hidden');
    aboutModal.classList.add('visible');
  });

  closeAboutBtn.addEventListener('click', () => {
    aboutModal.classList.remove('visible');
    aboutModal.classList.add('hidden');
  });

  captureBtn.addEventListener('click', () => {
    const dataUrl = captureCanvas();
    const link = document.createElement('a');
    link.download = `NTRPY_STATE_0_${seedInput.value.substring(0,6)}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
});
