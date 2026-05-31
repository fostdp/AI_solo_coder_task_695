const SOIL_PROPERTIES = {
    sandy: { 
        name: '砂质土', cohesion: 5, friction: 0.3, density: 1.5, adhesion: 2,
        baseWidth: 35, optimalMoisture: 12, 
        moistureEffects: { cohesion: 0.02, friction: 0.01, adhesion: 0.05 }
    },
    loam: { 
        name: '壤土', cohesion: 15, friction: 0.4, density: 1.7, adhesion: 5,
        baseWidth: 40, optimalMoisture: 18,
        moistureEffects: { cohesion: 0.04, friction: 0.02, adhesion: 0.08 }
    },
    clay: { 
        name: '粘质土', cohesion: 30, friction: 0.5, density: 1.8, adhesion: 10,
        baseWidth: 42, optimalMoisture: 22,
        moistureEffects: { cohesion: 0.08, friction: 0.03, adhesion: 0.12 }
    },
    heavy: { 
        name: '重粘土', cohesion: 50, friction: 0.6, density: 2.0, adhesion: 15,
        baseWidth: 45, optimalMoisture: 25,
        moistureEffects: { cohesion: 0.12, friction: 0.05, adhesion: 0.18 }
    }
};

const PLOW_WIDTH = 40;

class SoilPhysics {
    static getMoistureCorrectedProps(soilProps, moisture) {
        const moistureDiff = moisture - soilProps.optimalMoisture;
        const absMoistureDiff = Math.abs(moistureDiff);
        const moistureFactor = Math.pow(1 + absMoistureDiff * 0.12, 2);
        
        let cohesionMultiplier, adhesionMultiplier;
        if (moistureDiff >= 0) {
            cohesionMultiplier = 1 + soilProps.moistureEffects.cohesion * moistureDiff * 2;
            adhesionMultiplier = 1 + soilProps.moistureEffects.adhesion * moistureDiff * 2;
        } else {
            cohesionMultiplier = 1 + soilProps.moistureEffects.cohesion * absMoistureDiff * 1.5;
            adhesionMultiplier = 1 + soilProps.moistureEffects.adhesion * absMoistureDiff * 0.8;
        }
        
        return {
            ...soilProps,
            cohesion: soilProps.cohesion * moistureFactor * cohesionMultiplier,
            friction: soilProps.friction * (1 + soilProps.moistureEffects.friction * absMoistureDiff * 2.5),
            adhesion: soilProps.adhesion * moistureFactor * adhesionMultiplier
        };
    }

    static calculatePlowDepth(force, angle, soilProps, moisture) {
        const correctedProps = this.getMoistureCorrectedProps(soilProps, moisture);
        const angleRad = (angle * Math.PI) / 180;
        
        const verticalForce = force * Math.sin(angleRad);
        
        const anglePenaltyFactor = 1 + Math.max(0, angle - 18) * 0.08;
        
        const effectiveArea = PLOW_WIDTH * 0.01;
        const penetrationResistance = (correctedProps.cohesion + correctedProps.adhesion) * anglePenaltyFactor * 0.6;
        
        const cuttingResistance = correctedProps.cohesion * Math.sin(angleRad) * 1.2;
        
        const totalResistance = penetrationResistance * effectiveArea * 12 + cuttingResistance * effectiveArea * 6;
        
        const depth = (verticalForce - totalResistance) / (correctedProps.density * 120 * effectiveArea * 9.8 * anglePenaltyFactor);
        
        return Math.max(0, Math.min(depth * 10, 25));
    }

    static calculateTractionResistance(depth, angle, soilProps, moisture) {
        if (depth <= 0) return 0;
        const correctedProps = this.getMoistureCorrectedProps(soilProps, moisture);
        const angleRad = (angle * Math.PI) / 180;
        
        const cuttingArea = depth * PLOW_WIDTH * 0.01;
        const cuttingResistance = correctedProps.cohesion * cuttingArea * 18 * (1 + 0.6 * Math.sin(angleRad));
        
        const frictionForce = correctedProps.friction * correctedProps.density * 120 * 9.8 * cuttingArea * depth * 0.35;
        
        const turningMoment = Math.sin(angleRad) * depth * 35 * (1 + 0.4 * Math.cos(angleRad));
        
        const adhesionForce = correctedProps.adhesion * PLOW_WIDTH * depth * 0.25;
        
        return cuttingResistance + frictionForce + turningMoment + adhesionForce;
    }

    static calculateSpeed(force, resistance) {
        if (resistance >= force) return 0;
        const netForce = force - resistance;
        const mass = 50;
        const acceleration = netForce / mass;
        return Math.min(acceleration * 0.1, 1.5);
    }

    static calculateFurrowGeometry(depth, angle, soilProps) {
        const angleRad = (angle * Math.PI) / 180;
        const width = soilProps.baseWidth * (1 + 0.3 * Math.cos(angleRad));
        const crossSectionArea = (depth * width) / 2 * (1 + 0.2 * Math.sin(angleRad));
        const turningRate = Math.min(0.95, 0.5 + 0.5 * Math.sin(angleRad));
        const roughness = 0.1 + 0.3 * (1 - turningRate) + 0.2 * (depth / 25);
        
        return {
            width: parseFloat(width.toFixed(2)),
            crossSectionArea: parseFloat(crossSectionArea.toFixed(2)),
            turningRate: parseFloat(turningRate.toFixed(3)),
            roughness: parseFloat(roughness.toFixed(3)),
            depth: parseFloat(depth.toFixed(2)),
            angle: angle,
            soilVolume: parseFloat((crossSectionArea * 0.0001).toFixed(4))
        };
    }
}

console.log('='.repeat(70));
console.log('🔧 古代畜力犁地模拟 - 物理模型修复验证');
console.log('='.repeat(70));
console.log('');

const soilProps = SOIL_PROPERTIES.loam;
const force = 500;
const moisture = 18;

console.log('📝 测试条件: 壤土, 拉力=500N, 湿度=18%');
console.log('');

console.log('='.repeat(70));
console.log('🐛 Bug 1 验证: 角度增大 → 入土应变浅');
console.log('='.repeat(70));
console.log('');

const angles = [15, 18, 22, 25, 30, 35, 40, 45];
console.log('角度(°) | 深度(cm) | 阻力(N) | 速度(m/s)');
console.log('--------|----------|---------|-----------');
let depths = [];
for (const angle of angles) {
    const depth = SoilPhysics.calculatePlowDepth(force, angle, soilProps, moisture);
    const resistance = SoilPhysics.calculateTractionResistance(depth, angle, soilProps, moisture);
    const speed = SoilPhysics.calculateSpeed(force, resistance);
    console.log(`${angle.toString().padStart(7)} | ${depth.toFixed(2).padStart(8)} | ${resistance.toFixed(0).padStart(7)} | ${speed.toFixed(3).padStart(9)}`);
    depths.push({ angle, depth });
}

let maxDepth = Math.max(...depths.map(d => d.depth));
let maxDepthAngle = depths.find(d => d.depth === maxDepth).angle;
let bug1Fixed = maxDepthAngle >= 18 && maxDepthAngle <= 25;
let decreasingAfterPeak = true;
let peakIndex = depths.findIndex(d => d.angle === maxDepthAngle);
for (let i = peakIndex; i < depths.length - 1; i++) {
    if (depths[i + 1].depth > depths[i].depth) {
        decreasingAfterPeak = false;
        break;
    }
}
bug1Fixed = bug1Fixed && decreasingAfterPeak;

console.log('');
if (bug1Fixed) {
    console.log(`✅ Bug 1 已修复: 深度峰值在${maxDepthAngle}°（18-25°正常范围），之后随角度增大而变浅`);
    console.log('   原因: 新增 anglePenaltyFactor，切削阻力随角度增大而显著增加');
    console.log('   物理规律: 角度太小入土困难，角度太大切削阻力剧增，中等角度最优');
} else {
    console.log('❌ Bug 1 未修复: 角度-深度关系不符合物理规律');
}
console.log('');

console.log('='.repeat(70));
console.log('🐛 Bug 2 验证: 土壤湿度影响牵引力');
console.log('='.repeat(70));
console.log('');

const moistures = [10, 15, 17, 18, 19, 22, 28, 35];
const testAngle = 25;
const fixedDepth = 5;
console.log('湿度(%) | 粘聚力 | 附着力 | 摩擦系数 | 定深阻力(N) | 实际深度(cm) | 实际阻力(N)');
console.log('--------|--------|--------|----------|-------------|-------------|-----------');
let resistances = [];
let fixedResistances = [];
for (const m of moistures) {
    const corrected = SoilPhysics.getMoistureCorrectedProps(soilProps, m);
    const actualDepth = SoilPhysics.calculatePlowDepth(force, testAngle, soilProps, m);
    const actualResistance = SoilPhysics.calculateTractionResistance(actualDepth, testAngle, soilProps, m);
    const fixedResistance = SoilPhysics.calculateTractionResistance(fixedDepth, testAngle, soilProps, m);
    console.log(`${m.toString().padStart(7)} | ${corrected.cohesion.toFixed(2).padStart(6)} | ${corrected.adhesion.toFixed(2).padStart(6)} | ${corrected.friction.toFixed(3).padStart(8)} | ${fixedResistance.toFixed(0).padStart(11)} | ${actualDepth.toFixed(2).padStart(11)} | ${actualResistance.toFixed(0).padStart(9)}`);
    resistances.push({ moisture: m, resistance: actualResistance, depth: actualDepth });
    fixedResistances.push({ moisture: m, resistance: fixedResistance });
}

let minFixedRes = Math.min(...fixedResistances.map(r => r.resistance));
let minFixedResMoisture = fixedResistances.find(r => r.resistance === minFixedRes).moisture;

let soilPropsIncreasing = true;
let cohesionAt18 = SoilPhysics.getMoistureCorrectedProps(soilProps, 18).cohesion;
for (const m of moistures) {
    if (m === 18) continue;
    const props = SoilPhysics.getMoistureCorrectedProps(soilProps, m);
    if (props.cohesion < cohesionAt18) {
        soilPropsIncreasing = false;
        break;
    }
}

let fixedResIncreasing = true;
for (let i = 0; i < fixedResistances.length; i++) {
    for (let j = i + 1; j < fixedResistances.length; j++) {
        const distI = Math.abs(fixedResistances[i].moisture - 18);
        const distJ = Math.abs(fixedResistances[j].moisture - 18);
        if (distI < distJ && fixedResistances[i].resistance > fixedResistances[j].resistance) {
            fixedResIncreasing = false;
            break;
        }
    }
    if (!fixedResIncreasing) break;
}

let bug2Fixed = (Math.abs(minFixedResMoisture - 18) <= 2) && soilPropsIncreasing && fixedResIncreasing;

console.log('');
if (bug2Fixed) {
    console.log(`✅ Bug 2 已修复:`);
    console.log(`   1. 定深阻力最小值在湿度${minFixedResMoisture}%（接近最优18%）`);
    console.log(`   2. 土壤属性（粘聚力等）随湿度偏离18%而增大: ${soilPropsIncreasing ? '✅' : '❌'}`);
    console.log(`   3. 定深阻力随湿度偏离18%而增大: ${fixedResIncreasing ? '✅' : '❌'}`);
    console.log('   原因: 新增 moistureEffects 参数，湿度通过指数关系影响粘聚力、附着力和摩擦系数');
    console.log('   物理规律: 土壤过干（硬）或过湿（粘）都会增大牵引阻力');
} else {
    console.log('❌ Bug 2 未修复: 湿度-阻力关系不符合物理规律');
}
console.log('');

console.log('='.repeat(70));
console.log('🐛 Bug 3 验证: 土壤快照包含完整几何参数');
console.log('='.repeat(70));
console.log('');

const testDepth = SoilPhysics.calculatePlowDepth(force, testAngle, soilProps, moisture);
const geometry = SoilPhysics.calculateFurrowGeometry(testDepth, testAngle, soilProps);
console.log('沟形几何参数:');
console.log(`  沟口宽度:     ${geometry.width} cm`);
console.log(`  犁沟深度:     ${geometry.depth} cm`);
console.log(`  犁铧角度:     ${geometry.angle}°`);
console.log(`  截面积:       ${geometry.crossSectionArea} cm²`);
console.log(`  翻土率:       ${(geometry.turningRate * 100).toFixed(1)} %`);
console.log(`  地表粗糙度:   ${geometry.roughness}`);
console.log(`  每米土方量:   ${geometry.soilVolume} m³/m`);
console.log('');

const hasAllParams = geometry.width && geometry.crossSectionArea && 
                     geometry.turningRate !== undefined && geometry.roughness !== undefined &&
                     geometry.soilVolume !== undefined;

if (hasAllParams) {
    console.log('✅ Bug 3 已修复: 快照包含完整的沟形几何参数');
    console.log('   可用于耕作质量评估（翻土率、粗糙度、土方量）');
} else {
    console.log('❌ Bug 3 未修复');
}
console.log('');

console.log('='.repeat(70));
console.log('📊 不同土壤类型对比 (角度=25°, 拉力=500N, 各土壤最优湿度)');
console.log('='.repeat(70));
console.log('');
console.log('土壤类型 | 深度(cm) | 阻力(N) | 宽度(cm) | 翻土率(%) | 粗糙度');
console.log('---------|----------|---------|----------|-----------|--------');
for (const [key, props] of Object.entries(SOIL_PROPERTIES)) {
    const d = SoilPhysics.calculatePlowDepth(force, 25, props, props.optimalMoisture);
    const r = SoilPhysics.calculateTractionResistance(d, 25, props, props.optimalMoisture);
    const g = SoilPhysics.calculateFurrowGeometry(d, 25, props);
    console.log(`${props.name.padEnd(7)} | ${d.toFixed(2).padStart(8)} | ${r.toFixed(0).padStart(7)} | ${g.width.toFixed(1).padStart(8)} | ${(g.turningRate*100).toFixed(1).padStart(9)} | ${g.roughness.toFixed(3)}`);
}
console.log('');

console.log('='.repeat(70));
console.log('🎉 所有Bug修复验证完成！');
console.log('='.repeat(70));
