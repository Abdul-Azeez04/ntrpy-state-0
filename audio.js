// audio.js
// A procedural dark ambient drone driven by the numeric seed

let audioCtx;
let oscillators = [];
let gainNode;
let isPlaying = false;

// Simple PRNG
function mulberry32(a) {
    return function() {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

export function initAudio(seed) {
  // If already playing, we need to stop the old audio first to generate a new one
  if (isPlaying && audioCtx) {
    oscillators.forEach(osc => {
      try { osc.stop(); } catch(e){}
    });
    oscillators = [];
    gainNode.disconnect();
    isPlaying = false;
  }
  
  const random = mulberry32(seed);

  // Initialize context
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  
  gainNode = audioCtx.createGain();
  gainNode.gain.value = 0; // start silent
  gainNode.connect(audioCtx.destination);
  
  // Pick a base frequency between 40Hz and 90Hz deterministically
  const baseFreq = 40 + (random() * 50); 
  
  // Generate unique detunes/harmonics to form a unique "chord" for this seed
  const detunes = [0]; 
  for(let i=0; i<4; i++) {
     // Values between -24 and +24 semitones (in cents, so * 100)
     const interval = Math.floor((random() * 48) - 24) * 100;
     // Add slight natural chorusing
     const drift = (random() * 20) - 10;
     detunes.push(interval + drift);
  }
  
  // Create a lowpass filter to keep it dark
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 100 + (random() * 200); // 100 to 300hz
  filter.Q.value = random() * 10 + 2;
  filter.connect(gainNode);
  
  // LFO to slowly modulate filter frequency
  const lfo = audioCtx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 0.05 + (random() * 0.1); // slow shift
  
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 50 + random() * 100; 
  
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
  oscillators.push(lfo);

  detunes.forEach((detune) => {
    const osc = audioCtx.createOscillator();
    // 50% chance of sawtooth (gritty) vs sine (smooth)
    osc.type = random() > 0.5 ? 'sawtooth' : 'sine'; 
    osc.frequency.value = baseFreq;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start();
    oscillators.push(osc);
  });
  
  isPlaying = true;
}

export function fadeAudioIn() {
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  // Fade in over 3 seconds
  if (gainNode) gainNode.gain.setTargetAtTime(0.3, audioCtx.currentTime, 1.5);
}

export function fadeAudioOut() {
  if (gainNode) {
    // Fade out over 0.5 seconds
    gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.5);
  }
}

