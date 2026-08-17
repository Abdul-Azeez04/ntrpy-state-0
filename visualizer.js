// visualizer.js
// Procedural fluid/chaos particle system seeded by the wallet address

let canvas, ctx;
let particles = [];
let animationFrameId;
let currentSeed = 0;
let width, height;
let mouse = { x: -1000, y: -1000 }; // Out of bounds initially

// Track mouse
window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});
window.addEventListener('mouseout', () => {
    mouse.x = -1000;
    mouse.y = -1000;
});

// Simple PRNG based on Mulberry32
function mulberry32(a) {
    return function() {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

let random; // function

class Particle {
    constructor(baseHue) {
        this.baseHue = baseHue;
        this.reset();
    }

    reset() {
        this.x = random() * width;
        this.y = random() * height;
        this.vx = (random() - 0.5) * 2;
        this.vy = (random() - 0.5) * 2;
        this.life = random() * 100 + 50;
        this.maxLife = this.life;
        
        const hue = (this.baseHue + (random() * 60 - 30)) % 360;
        const saturation = Math.floor(random() * 40) + 60;
        const lightness = Math.floor(random() * 50) + 30;
        this.color = `hsla(${hue}, ${saturation}%, ${lightness}%, ${random() * 0.5 + 0.1})`;
        this.size = random() * 2 + 0.5;
    }

    update(noiseField) {
        const gridX = Math.floor(this.x / noiseField.scale);
        const gridY = Math.floor(this.y / noiseField.scale);
        
        let angle = 0;
        if (noiseField.grid[gridX] && noiseField.grid[gridX][gridY]) {
            angle = noiseField.grid[gridX][gridY];
        } else {
            angle = random() * Math.PI * 2;
        }

        this.vx += Math.cos(angle) * 0.1;
        this.vy += Math.sin(angle) * 0.1;

        // Interactive Mouse Repulsion
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const distSq = dx*dx + dy*dy;
        const interactRadius = 15000; // Radius squared (approx 120px)

        if (distSq < interactRadius) {
            const force = (interactRadius - distSq) / interactRadius;
            this.vx += (dx / Math.sqrt(distSq)) * force * 2;
            this.vy += (dy / Math.sqrt(distSq)) * force * 2;
            
            // Particles get "hot" when disrupted
            ctx.fillStyle = '#fff';
        } else {
            ctx.fillStyle = this.color;
        }

        this.vx *= 0.95;
        this.vy *= 0.95;

        this.x += this.vx;
        this.y += this.vy;
        
        this.life -= 1;

        // Wrap edges
        if (this.x < 0) this.x = width;
        if (this.x > width) this.x = 0;
        if (this.y < 0) this.y = height;
        if (this.y > height) this.y = 0;

        if (this.life <= 0) {
            this.reset();
        }
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Precompute a static noise field based on the seed
const noiseField = {
    scale: 20,
    grid: [],
    generate() {
        const cols = Math.ceil(width / this.scale);
        const rows = Math.ceil(height / this.scale);
        this.grid = new Array(cols);
        for (let i = 0; i < cols; i++) {
            this.grid[i] = new Array(rows);
            for (let j = 0; j < rows; j++) {
                // Determine angle based on seed and position
                const angle = random() * Math.PI * 4; 
                this.grid[i][j] = angle;
            }
        }
    }
};

export function startVisualizer(canvasElement, numericSeed) {
    canvas = canvasElement;
    ctx = canvas.getContext('2d', { alpha: false });
    currentSeed = numericSeed;
    
    // Initialize deterministic PRNG
    random = mulberry32(currentSeed);
    
    resize();
    window.addEventListener('resize', resize);
    
    noiseField.generate();
    
    // Create particles
    particles = [];
    const baseHue = Math.floor(random() * 360);
    const numParticles = Math.min(window.innerWidth, 1500); // Scale by screen size
    for (let i = 0; i < numParticles; i++) {
        particles.push(new Particle(baseHue));
    }

    // Clear canvas entirely to black first
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, width, height);

    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    animate();
}

export function stopVisualizer() {
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    window.removeEventListener('resize', resize);
}

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    
    // Only regenerate noise field if we need to expand it, or just do it anyway
    if (random) {
        let tempRand = mulberry32(currentSeed); // reset to get deterministic noise grid
        let oldRand = random;
        random = tempRand;
        noiseField.generate();
        random = oldRand; // restore state
    }
}

function animate() {
    // Fade effect for trails
    ctx.fillStyle = 'rgba(5, 5, 5, 0.05)';
    ctx.fillRect(0, 0, width, height);

    particles.forEach(p => {
        p.update(noiseField);
        p.draw();
    });

    animationFrameId = requestAnimationFrame(animate);
}

export function captureCanvas() {
    // Returns a data URL of the canvas image
    return canvas.toDataURL('image/png');
}
