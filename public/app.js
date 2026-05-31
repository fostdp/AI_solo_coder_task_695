const canvas = document.getElementById('plowCanvas');
const ctx = canvas.getContext('2d');
const curveCanvas = document.getElementById('curveCanvas');
const curveCtx = curveCanvas.getContext('2d');
const evolutionCanvas = document.getElementById('evolutionCanvas');
const evolutionCtx = evolutionCanvas.getContext('2d');

const { 
    SOIL_DATABASE, 
    ANCIENT_PLOW_TYPES,
    MoistureModel,
    CuttingModel,
    FurrowGeometryModel,
    TillageCalculator,
    AncientTillingSession,
    PLOW_WIDTH: FW_PLOW_WIDTH
} = AncientPlowFramework;

const PLOW_WIDTH = FW_PLOW_WIDTH;
const PLOW_HEIGHT = 60;
const GROUND_Y = 350;
const GRAVITY = 0.5;

let state = {
    isRunning: false,
    plowAngle: 25,
    animalForce: 500,
    soilType: 'loam',
    soilMoisture: 18,
    plowType: 'tang_plow',
    plowPosition: 50,
    plowDepth: 0,
    tractionResistance: 0,
    speed: 0,
    soilParticles: [],
    turnedSoil: [],
    lastParameterId: null,
    furrowGeometry: {
        width: 0,
        crossSectionArea: 0,
        turningRate: 0,
        roughness: 0,
        depth: 0,
        angle: 0
    },
    angleDepthCurve: [],
    plowDatabase: null,
    currentAnalysis: null
};

let tillingSession = new AncientTillingSession({
    plowType: 'tang_plow',
    soilType: 'loam',
    moisture: 18,
    animalForce: 500,
    currentAngle: 25
});

class SoilParticle {
    constructor(x, y, size) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.vx = (Math.random() - 0.5) * 3;
        this.vy = -Math.random() * 5 - 2;
        this.rotation = 0;
        this.rotationSpeed = (Math.random() - 0.5) * 0.2;
        this.landed = false;
        this.color = this.getRandomBrown();
    }

    getRandomBrown() {
        const colors = ['#8B4513', '#A0522D', '#CD853F', '#D2691E', '#DEB887'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        if (this.landed) return;
        this.vy += GRAVITY;
        this.x += this.vx;
        this.y += this.vy;
        this.rotation += this.rotationSpeed;
        if (this.y >= GROUND_Y) {
            this.y = GROUND_Y;
            this.landed = true;
            this.vx = 0;
            this.vy = 0;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class TurnedSoil {
    constructor(x, depth) {
        this.x = x;
        this.depth = depth;
        this.height = depth * 0.6;
        this.width = PLOW_WIDTH * 1.5;
        this.color = '#8B4513';
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(this.x - this.width / 2, GROUND_Y);
        ctx.quadraticCurveTo(
            this.x, GROUND_Y - this.height * 2,
            this.x + this.width / 2, GROUND_Y - this.height
        );
        ctx.lineTo(this.x + this.width / 2, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

function drawSky() {
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, GROUND_Y);
    
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(700, 80, 40, 0, Math.PI * 2);
    ctx.fill();
    
    drawCloud(150, 60);
    drawCloud(400, 100);
    drawCloud(600, 50);
}

function drawCloud(x, y) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, 25, 0, Math.PI * 2);
    ctx.arc(x + 30, y - 10, 30, 0, Math.PI * 2);
    ctx.arc(x + 60, y, 25, 0, Math.PI * 2);
    ctx.fill();
}

function drawGround() {
    const gradient = ctx.createLinearGradient(0, GROUND_Y, 0, canvas.height);
    gradient.addColorStop(0, '#8B7355');
    gradient.addColorStop(1, '#5D4E37');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
    
    ctx.strokeStyle = '#6B5344';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 30) {
        ctx.beginPath();
        ctx.moveTo(i, GROUND_Y + 10);
        ctx.lineTo(i + 15, GROUND_Y + 20);
        ctx.stroke();
    }
}

function drawPlow(x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    
    const angleRad = (angle * Math.PI) / 180;
    ctx.rotate(angleRad);
    
    ctx.fillStyle = '#8B4513';
    ctx.strokeStyle = '#654321';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PLOW_WIDTH * 0.5, PLOW_HEIGHT * 0.5);
    ctx.quadraticCurveTo(
        PLOW_WIDTH + 30, PLOW_HEIGHT * 0.3,
        PLOW_WIDTH + 80, PLOW_HEIGHT * 0.1
    );
    ctx.lineTo(PLOW_WIDTH + 85, PLOW_HEIGHT * 0.1);
    ctx.lineTo(PLOW_WIDTH + 80, PLOW_HEIGHT * 0.2);
    ctx.quadraticCurveTo(
        PLOW_WIDTH + 35, PLOW_HEIGHT * 0.4,
        PLOW_WIDTH * 0.5, PLOW_HEIGHT * 0.6
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#4A4A4A';
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(PLOW_WIDTH, PLOW_HEIGHT * 0.3);
    ctx.lineTo(PLOW_WIDTH * 0.5, PLOW_HEIGHT);
    ctx.lineTo(-PLOW_WIDTH * 0.3, PLOW_HEIGHT * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#2F2F2F';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(PLOW_WIDTH * 0.3, PLOW_HEIGHT * 0.15);
    ctx.lineTo(0, PLOW_HEIGHT * 0.3);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = '#696969';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(PLOW_WIDTH * (0.1 + i * 0.15), PLOW_HEIGHT * (0.2 + i * 0.2));
        ctx.lineTo(PLOW_WIDTH * (0.4 + i * 0.15), PLOW_HEIGHT * (0.4 + i * 0.15));
        ctx.stroke();
    }
    
    ctx.fillStyle = '#5D4037';
    ctx.beginPath();
    ctx.ellipse(-PLOW_WIDTH * 0.1, PLOW_HEIGHT * 0.55, PLOW_WIDTH * 0.15, PLOW_HEIGHT * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

function drawAnimal(x, y, isMoving) {
    ctx.save();
    ctx.translate(x, y);
    
    const legOffset = isMoving ? Math.sin(Date.now() / 100) * 5 : 0;
    
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.ellipse(0, 0, 40, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#A0522D';
    ctx.beginPath();
    ctx.ellipse(0, -5, 35, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.ellipse(50, -15, 20, 15, 0.3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.ellipse(60, -20, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#654321';
    ctx.beginPath();
    ctx.moveTo(45, -30);
    ctx.lineTo(50, -45);
    ctx.lineTo(55, -30);
    ctx.closePath();
    ctx.fill();
    
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(55, -18, 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(56, -19, 1, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#654321';
    ctx.fillRect(-25, 20, 8, 30 + legOffset);
    ctx.fillRect(15, 20, 8, 30 - legOffset);
    
    ctx.fillStyle = '#2F2F2F';
    ctx.fillRect(-25, 45 + legOffset, 10, 8);
    ctx.fillRect(15, 45 - legOffset, 10, 8);
    
    ctx.fillStyle = '#D2691E';
    ctx.beginPath();
    ctx.ellipse(58, -12, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = '#654321';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, -10);
    ctx.quadraticCurveTo(-50, -20, -45, 0);
    ctx.stroke();
    
    ctx.strokeStyle = '#4A4A4A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-35, 0);
    ctx.lineTo(-60, -5);
    ctx.stroke();
    
    ctx.restore();
}

function drawFurrow(startX, endX, depth) {
    if (depth <= 0) return;
    ctx.fillStyle = '#5D4E37';
    ctx.beginPath();
    ctx.moveTo(startX, GROUND_Y);
    ctx.lineTo(startX, GROUND_Y + depth * 2);
    ctx.lineTo(endX, GROUND_Y + depth * 2);
    ctx.lineTo(endX, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = '#4A3728';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
        const yPos = GROUND_Y + depth * 0.4 * (i + 1);
        ctx.beginPath();
        ctx.moveTo(startX + 5, yPos);
        ctx.lineTo(endX - 5, yPos);
        ctx.stroke();
    }
}

function drawAngleDepthCurve() {
    const w = curveCanvas.width;
    const h = curveCanvas.height;
    const padding = { left: 50, right: 20, top: 20, bottom: 40 };
    
    curveCtx.clearRect(0, 0, w, h);
    
    curveCtx.fillStyle = '#f5f5f5';
    curveCtx.fillRect(0, 0, w, h);
    
    curveCtx.strokeStyle = '#e0e0e0';
    curveCtx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = padding.top + (h - padding.top - padding.bottom) * (i / 5);
        curveCtx.beginPath();
        curveCtx.moveTo(padding.left, y);
        curveCtx.lineTo(w - padding.right, y);
        curveCtx.stroke();
    }
    
    const curve = generateAngleDepthCurve();
    state.angleDepthCurve = curve;
    
    const maxDepth = Math.max(...curve.map(p => p.depth)) * 1.2;
    const minAngle = 10;
    const maxAngle = 45;
    
    curveCtx.strokeStyle = '#667eea';
    curveCtx.lineWidth = 3;
    curveCtx.beginPath();
    
    curve.forEach((point, i) => {
        const x = padding.left + (w - padding.left - padding.right) * ((point.angle - minAngle) / (maxAngle - minAngle));
        const y = h - padding.bottom - (h - padding.top - padding.bottom) * (point.depth / maxDepth);
        
        if (i === 0) {
            curveCtx.moveTo(x, y);
        } else {
            curveCtx.lineTo(x, y);
        }
    });
    curveCtx.stroke();
    
    curveCtx.strokeStyle = '#a0a0ff';
    curveCtx.lineWidth = 1;
    curve.forEach((point, i) => {
        const x = padding.left + (w - padding.left - padding.right) * ((point.angle - minAngle) / (maxAngle - minAngle));
        const y = h - padding.bottom - (h - padding.top - padding.bottom) * (point.depth / maxDepth);
        
        curveCtx.beginPath();
        curveCtx.moveTo(x, y);
        curveCtx.lineTo(x, h - padding.bottom);
        curveCtx.stroke();
    });
    
    const currentAngle = state.plowAngle;
    const currentDepth = state.plowDepth;
    const currentX = padding.left + (w - padding.left - padding.right) * ((currentAngle - minAngle) / (maxAngle - minAngle));
    const currentY = h - padding.bottom - (h - padding.top - padding.bottom) * (currentDepth / maxDepth);
    
    curveCtx.fillStyle = '#ff6b6b';
    curveCtx.beginPath();
    curveCtx.arc(currentX, currentY, 8, 0, Math.PI * 2);
    curveCtx.fill();
    
    curveCtx.fillStyle = '#fff';
    curveCtx.font = 'bold 10px Arial';
    curveCtx.textAlign = 'center';
    curveCtx.fillText('●', currentX, currentY + 4);
    
    curveCtx.fillStyle = '#333';
    curveCtx.font = '12px Arial';
    curveCtx.textAlign = 'center';
    for (let angle = 10; angle <= 45; angle += 5) {
        const x = padding.left + (w - padding.left - padding.right) * ((angle - minAngle) / (maxAngle - minAngle));
        curveCtx.fillText(angle + '°', x, h - padding.bottom + 20);
    }
    
    curveCtx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
        const depth = maxDepth * (i / 5);
        const y = h - padding.bottom - (h - padding.top - padding.bottom) * (i / 5);
        curveCtx.fillText(depth.toFixed(1) + 'cm', padding.left - 5, y + 4);
    }
    
    curveCtx.fillStyle = '#333';
    curveCtx.font = 'bold 12px Arial';
    curveCtx.textAlign = 'center';
    curveCtx.fillText('犁铧角度 (°)', w / 2, h - 5);
    
    curveCtx.save();
    curveCtx.translate(15, h / 2);
    curveCtx.rotate(-Math.PI / 2);
    curveCtx.fillText('犁沟深度 (cm)', 0, 0);
    curveCtx.restore();
}

function generateAngleDepthCurve() {
    const curve = [];
    const tempSession = new AncientTillingSession({
        plowType: state.plowType,
        soilType: state.soilType,
        moisture: state.soilMoisture,
        animalForce: state.animalForce,
        currentAngle: 20
    });
    
    for (let angle = 10; angle <= 45; angle += 1) {
        tempSession.setAngle(angle);
        const record = tempSession.compute();
        curve.push({
            angle: angle,
            depth: record.depth,
            resistance: record.resistance
        });
    }
    
    return curve;
}

function drawEvolutionChart() {
    const w = evolutionCanvas.width;
    const h = evolutionCanvas.height;
    const padding = { left: 50, right: 20, top: 20, bottom: 30 };
    
    evolutionCtx.clearRect(0, 0, w, h);
    
    evolutionCtx.fillStyle = '#f5f5f5';
    evolutionCtx.fillRect(0, 0, w, h);
    
    const plows = [
        { id: 'huangdi_plow', name: '黄帝', efficiency: 0.65, color: '#e74c3c' },
        { id: 'xia_plow', name: '夏代', efficiency: 0.70, color: '#e67e22' },
        { id: 'zhou_plow', name: '周代', efficiency: 0.75, color: '#f39c12' },
        { id: 'han_plow', name: '汉代', efficiency: 0.82, color: '#27ae60' },
        { id: 'wei_jin_plow', name: '魏晋', efficiency: 0.85, color: '#1abc9c' },
        { id: 'tang_plow', name: '唐代', efficiency: 0.92, color: '#3498db' },
        { id: 'song_plow', name: '宋代', efficiency: 0.94, color: '#9b59b6' },
        { id: 'ming_qing_plow', name: '明清', efficiency: 0.96, color: '#8e44ad' }
    ];
    
    const barWidth = (w - padding.left - padding.right) / plows.length - 10;
    
    plows.forEach((plow, i) => {
        const x = padding.left + i * (barWidth + 10);
        const barHeight = (h - padding.top - padding.bottom) * plow.efficiency;
        const y = h - padding.bottom - barHeight;
        
        evolutionCtx.fillStyle = plow.color;
        evolutionCtx.fillRect(x, y, barWidth, barHeight);
        
        evolutionCtx.fillStyle = '#333';
        evolutionCtx.font = '11px Arial';
        evolutionCtx.textAlign = 'center';
        evolutionCtx.fillText(plow.name, x + barWidth / 2, h - padding.bottom + 15);
        
        evolutionCtx.fillText((plow.efficiency * 100).toFixed(0) + '%', x + barWidth / 2, y - 5);
        
        if (plow.id === state.plowType) {
            evolutionCtx.strokeStyle = '#ff6b6b';
            evolutionCtx.lineWidth = 3;
            evolutionCtx.strokeRect(x - 2, y - 2, barWidth + 4, barHeight + 4);
        }
    });
    
    evolutionCtx.fillStyle = '#333';
    evolutionCtx.font = 'bold 12px Arial';
    evolutionCtx.textAlign = 'center';
    evolutionCtx.fillText('耕作效率对比 (%)', w / 2, h - 5);
}

function updatePhysics() {
    tillingSession.setAngle(state.plowAngle);
    tillingSession.setMoisture(state.soilMoisture);
    tillingSession.setSoilType(state.soilType);
    tillingSession.setAnimalForce(state.animalForce);
    
    const record = tillingSession.compute();
    
    state.plowDepth = record.depth;
    state.tractionResistance = record.resistance;
    state.speed = record.speed;
    state.furrowGeometry = record.geometry;
}

function generateSoilParticles() {
    if (!state.isRunning || state.speed <= 0) return;
    
    const particleCount = Math.floor(state.plowDepth / 3);
    for (let i = 0; i < particleCount; i++) {
        const particle = new SoilParticle(
            state.plowPosition + PLOW_WIDTH * 0.5 + Math.random() * 20,
            GROUND_Y - state.plowDepth * 1.5,
            Math.random() * 4 + 2
        );
        state.soilParticles.push(particle);
    }
    
    if (Math.random() < 0.1 && state.plowDepth > 3) {
        state.turnedSoil.push(new TurnedSoil(state.plowPosition + PLOW_WIDTH, state.plowDepth));
    }
}

function update() {
    if (!state.isRunning) return;
    
    updatePhysics();
    generateSoilParticles();
    
    state.plowPosition += state.speed * 2;
    if (state.plowPosition > canvas.width + 100) {
        state.plowPosition = -100;
    }
    
    state.soilParticles.forEach(p => p.update());
    state.soilParticles = state.soilParticles.filter(p => !p.landed || p.x > state.plowPosition - 200);
    
    updateDisplay();
    drawAngleDepthCurve();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawSky();
    drawGround();
    
    state.turnedSoil.forEach(ts => ts.draw(ctx));
    
    const furrowEnd = state.plowPosition + PLOW_WIDTH;
    if (state.plowDepth > 0 && state.plowPosition > 0) {
        drawFurrow(Math.max(0, state.plowPosition - 500), furrowEnd, state.plowDepth);
    }
    
    const plowY = GROUND_Y - state.plowDepth * 1.5;
    drawAnimal(state.plowPosition - 80, plowY - 20, state.isRunning);
    drawPlow(state.plowPosition, plowY, state.plowAngle);
    
    state.soilParticles.forEach(p => p.draw(ctx));
    
    requestAnimationFrame(animate);
}

function animate() {
    update();
    draw();
}

function updateDisplay() {
    document.getElementById('depthDisplay').textContent = state.plowDepth.toFixed(1) + ' cm';
    document.getElementById('resistanceDisplay').textContent = state.tractionResistance.toFixed(0) + ' N';
    document.getElementById('speedDisplay').textContent = state.speed.toFixed(2) + ' m/s';
    
    const geo = state.furrowGeometry;
    document.getElementById('widthDisplay').textContent = geo.width.toFixed(1) + ' cm';
    document.getElementById('areaDisplay').textContent = geo.crossSectionArea.toFixed(1) + ' cm²';
    document.getElementById('turningDisplay').textContent = (geo.turningRate * 100).toFixed(1) + ' %';
    document.getElementById('roughnessDisplay').textContent = geo.roughness.toFixed(3);
    document.getElementById('volumeDisplay').textContent = geo.soilVolume.toFixed(3) + ' m³/m';
    
    const soil = SOIL_DATABASE[state.soilType];
    const moistureCondition = MoistureModel.getMoistureCondition(state.soilMoisture, soil.optimalMoisture);
    const conditionTexts = {
        'optimal': '✅ 最适墒情',
        'slightly_dry': '⚠️ 略干',
        'slightly_wet': '⚠️ 略湿',
        'very_dry': '❌ 过干',
        'very_wet': '❌ 过湿'
    };
    const conditionEl = document.getElementById('moistureCondition');
    if (conditionEl) {
        conditionEl.textContent = conditionTexts[moistureCondition] || moistureCondition;
    }
    
    updateAnalysisDisplay();
}

async function updateAnalysisDisplay() {
    try {
        const response = await fetch('/api/analysis/tillage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                plow_type: state.plowType,
                plow_angle: state.plowAngle,
                animal_force: state.animalForce,
                soil_type: state.soilType,
                soil_moisture: state.soilMoisture,
                plow_depth: state.plowDepth,
                traction_resistance: state.tractionResistance,
                speed: state.speed,
                furrow_geometry: state.furrowGeometry
            })
        });
        
        const analysis = await response.json();
        state.currentAnalysis = analysis;
        
        document.getElementById('overallEfficiency').textContent = (analysis.efficiency.overall * 100).toFixed(1) + '%';
        document.getElementById('efficiencyBar').style.width = (analysis.efficiency.overall * 100) + '%';
        document.getElementById('effectiveForce').textContent = analysis.energy.effective_force.toFixed(0) + ' N';
        document.getElementById('energyConsumption').textContent = analysis.energy.consumption_per_hour.toFixed(1) + ' kJ/h';
        document.getElementById('qualityScore').textContent = analysis.quality.score.toFixed(3);
        
        const suggestionsContainer = document.getElementById('suggestionsContainer');
        suggestionsContainer.innerHTML = analysis.suggestions.map(s => {
            const levelClass = {
                'success': 'suggestion-success',
                'warning': 'suggestion-warning',
                'info': 'suggestion-info'
            }[s.level] || 'suggestion-info';
            
            const icon = {
                'success': '✅',
                'warning': '⚠️',
                'info': 'ℹ️'
            }[s.level] || 'ℹ️';
            
            return `<div class="suggestion-item ${levelClass}">${icon} ${s.message}</div>`;
        }).join('');
    } catch (err) {
    }
}

async function loadPlowDatabase() {
    try {
        const response = await fetch('/api/plows');
        state.plowDatabase = await response.json();
        updatePlowInfo();
    } catch (err) {
        console.error('加载犁具数据库失败:', err);
    }
}

function updatePlowInfo() {
    const plow = state.plowDatabase?.[state.plowType];
    if (!plow) return;
    
    document.getElementById('plowName').textContent = plow.name;
    document.getElementById('plowDynasty').textContent = plow.dynasty;
    
    const featuresContainer = document.getElementById('plowFeatures');
    featuresContainer.innerHTML = plow.features.map(f => 
        `<span class="plow-feature">${f}</span>`
    ).join('');
}

function updateStatusIndicator() {
    const indicator = document.getElementById('statusIndicator');
    const statusText = document.getElementById('simulationStatus');
    if (state.isRunning) {
        indicator.className = 'status-indicator status-running';
        statusText.textContent = '运行中';
    } else {
        indicator.className = 'status-indicator status-stopped';
        statusText.textContent = '已暂停';
    }
}

async function saveParameters() {
    try {
        const paramData = tillingSession.saveParameter({
            plow_position: state.plowPosition
        });
        
        const response = await fetch('/api/parameters', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(paramData)
        });
        const data = await response.json();
        state.lastParameterId = data.id;
        
        await fetch('/api/snapshots', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                parameter_id: data.id,
                soil_data: {
                    geometry: state.furrowGeometry,
                    moisture: state.soilMoisture,
                    soil_type: state.soilType,
                    turned_soil_count: state.turnedSoil.length,
                    particle_count: state.soilParticles.length,
                    angle_depth_curve: tillingSession.getAngleDepthCurve(),
                    furrows: FurrowGeometryModel.exportFurrowsForStorage(tillingSession.furrowStorage),
                    session_data: tillingSession.exportForBackend()
                },
                plow_position: state.plowPosition
            })
        });
        
        alert('参数和土壤快照保存成功！\n沟形数据已按角度存储。');
        loadHistory();
    } catch (err) {
        console.error('保存失败:', err);
        alert('保存失败，请确保服务器已启动');
    }
}

async function loadHistory() {
    try {
        const response = await fetch('/api/parameters');
        const data = await response.json();
        const panel = document.getElementById('historyPanel');
        
        if (data.length === 0) {
            panel.innerHTML = '<div style="color: #999; text-align: center;">暂无记录</div>';
            return;
        }
        
        panel.innerHTML = data.map(item => `
            <div class="history-item" onclick="loadParameter(${item.id}, ${item.plow_angle}, ${item.animal_force}, '${item.soil_type}', ${item.soil_moisture || 18}, '${item.plow_type || 'tang_plow'}')">
                <div>📅 ${new Date(item.created_at).toLocaleString()}</div>
                <div>角度: ${item.plow_angle}° | 拉力: ${item.animal_force}N | 湿度: ${item.soil_moisture || 18}%</div>
                <div>深度: ${item.plow_depth.toFixed(1)}cm | 阻力: ${item.traction_resistance.toFixed(0)}N</div>
                ${item.furrow_geometry ? `
                    <div style="color: #666; font-size: 11px; margin-top: 4px;">
                        沟宽: ${item.furrow_geometry.width}cm | 翻土率: ${(item.furrow_geometry.turningRate * 100).toFixed(1)}%
                    </div>
                ` : ''}
            </div>
        `).join('');
    } catch (err) {
        console.error('加载历史失败:', err);
    }
}

function loadParameter(id, angle, force, soilType, moisture, plowType) {
    state.plowAngle = angle;
    state.animalForce = force;
    state.soilType = soilType;
    state.soilMoisture = moisture || 18;
    state.plowType = plowType || 'tang_plow';
    
    document.getElementById('plowAngle').value = angle;
    document.getElementById('animalForce').value = force;
    document.getElementById('soilType').value = soilType;
    document.getElementById('soilMoisture').value = state.soilMoisture;
    document.getElementById('plowType').value = state.plowType;
    document.getElementById('angleValue').textContent = angle;
    document.getElementById('forceValue').textContent = force;
    document.getElementById('moistureValue').textContent = state.soilMoisture;
    
    tillingSession = new AncientTillingSession({
        plowType: state.plowType,
        soilType: state.soilType,
        moisture: state.soilMoisture,
        animalForce: state.animalForce,
        currentAngle: state.plowAngle
    });
    
    updatePhysics();
    updateDisplay();
    updatePlowInfo();
    drawEvolutionChart();
}

function initEventListeners() {
    document.getElementById('plowAngle').addEventListener('input', (e) => {
        state.plowAngle = parseFloat(e.target.value);
        document.getElementById('angleValue').textContent = state.plowAngle;
        updatePhysics();
        updateDisplay();
    });
    
    document.getElementById('animalForce').addEventListener('input', (e) => {
        state.animalForce = parseFloat(e.target.value);
        document.getElementById('forceValue').textContent = state.animalForce;
        updatePhysics();
        updateDisplay();
    });
    
    document.getElementById('soilMoisture').addEventListener('input', (e) => {
        state.soilMoisture = parseFloat(e.target.value);
        document.getElementById('moistureValue').textContent = state.soilMoisture;
        updatePhysics();
        updateDisplay();
    });
    
    document.getElementById('soilType').addEventListener('change', (e) => {
        state.soilType = e.target.value;
        const soil = SOIL_DATABASE[state.soilType];
        state.soilMoisture = soil.optimalMoisture;
        document.getElementById('soilMoisture').value = state.soilMoisture;
        document.getElementById('moistureValue').textContent = state.soilMoisture;
        updatePhysics();
        updateDisplay();
    });
    
    document.getElementById('plowType').addEventListener('change', (e) => {
        state.plowType = e.target.value;
        tillingSession = new AncientTillingSession({
            plowType: state.plowType,
            soilType: state.soilType,
            moisture: state.soilMoisture,
            animalForce: state.animalForce,
            currentAngle: state.plowAngle
        });
        updatePhysics();
        updateDisplay();
        updatePlowInfo();
        drawEvolutionChart();
    });
    
    document.getElementById('startBtn').addEventListener('click', () => {
        state.isRunning = !state.isRunning;
        updateStatusIndicator();
    });
    
    document.getElementById('resetBtn').addEventListener('click', () => {
        state.isRunning = false;
        state.plowPosition = 50;
        state.plowDepth = 0;
        state.tractionResistance = 0;
        state.speed = 0;
        state.soilParticles = [];
        state.turnedSoil = [];
        
        tillingSession = new AncientTillingSession({
            plowType: state.plowType,
            soilType: 'loam',
            moisture: 18,
            animalForce: 500,
            currentAngle: 25
        });
        
        state.soilType = 'loam';
        state.soilMoisture = 18;
        state.animalForce = 500;
        state.plowAngle = 25;
        
        document.getElementById('soilType').value = 'loam';
        document.getElementById('soilMoisture').value = 18;
        document.getElementById('animalForce').value = 500;
        document.getElementById('plowAngle').value = 25;
        document.getElementById('moistureValue').textContent = 18;
        document.getElementById('forceValue').textContent = 500;
        document.getElementById('angleValue').textContent = 25;
        
        updateStatusIndicator();
        updateDisplay();
    });
    
    document.getElementById('saveBtn').addEventListener('click', saveParameters);
    
    document.getElementById('analyzeBtn').addEventListener('click', () => {
        updateAnalysisDisplay();
        drawEvolutionChart();
    });
}

function init() {
    initEventListeners();
    loadPlowDatabase();
    updatePhysics();
    updateDisplay();
    loadHistory();
    drawAngleDepthCurve();
    drawEvolutionChart();
    animate();
}

window.loadParameter = loadParameter;
window.AncientPlowFramework = AncientPlowFramework;
init();
