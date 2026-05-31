const AncientPlowFramework = require('./public/plow-framework.js');

const {
    SOIL_DATABASE,
    ANCIENT_PLOW_TYPES,
    MoistureModel,
    CuttingModel,
    FurrowGeometryModel,
    TillageCalculator,
    AncientTillingSession
} = AncientPlowFramework;

console.log('='.repeat(80));
console.log('🏛️  古代耕作框架 - 架构验证测试');
console.log('='.repeat(80));
console.log('');

let allPassed = true;

function test(description, testFn) {
    try {
        const result = testFn();
        if (result) {
            console.log(`✅ ${description}`);
            return true;
        } else {
            console.log(`❌ ${description}`);
            allPassed = false;
            return false;
        }
    } catch (err) {
        console.log(`❌ ${description} - 异常: ${err.message}`);
        allPassed = false;
        return false;
    }
}

console.log('📚 【模块1: 土壤数据库验证】');
console.log('');

test('土壤数据库包含4种土壤类型', () => {
    return Object.keys(SOIL_DATABASE).length === 4;
});

test('壤土最优湿度为18%', () => {
    return SOIL_DATABASE.loam.optimalMoisture === 18;
});

test('每种土壤都有完整的参数', () => {
    for (const soil of Object.values(SOIL_DATABASE)) {
        if (!soil.baseCohesion || !soil.baseFriction || !soil.baseDensity || 
            !soil.optimalMoisture || !soil.moistureSensitivity) {
            return false;
        }
    }
    return true;
});

test('重粘土粘聚力 > 砂质土粘聚力', () => {
    return SOIL_DATABASE.heavy.baseCohesion > SOIL_DATABASE.sandy.baseCohesion;
});

console.log('');
console.log('🏺 【模块2: 古代犁具类型验证】');
console.log('');

test('犁具数据库包含3种古代犁', () => {
    return Object.keys(ANCIENT_PLOW_TYPES).length === 3;
});

test('唐代曲辕犁最优角度为20°', () => {
    return ANCIENT_PLOW_TYPES.tang_plow.angleRange.optimal === 20;
});

test('每种犁具都有角度范围和效率参数', () => {
    for (const plow of Object.values(ANCIENT_PLOW_TYPES)) {
        if (!plow.angleRange || !plow.depthRange || !plow.efficiency) {
            return false;
        }
    }
    return true;
});

console.log('');
console.log('💧 【模块3: 湿度模型验证】');
console.log('');

test('湿度18%时壤土墒情为optimal', () => {
    return MoistureModel.getMoistureCondition(18, 18) === 'optimal';
});

test('湿度10%时壤土墒情为very_dry', () => {
    return MoistureModel.getMoistureCondition(10, 18) === 'very_dry';
});

test('湿度30%时壤土墒情为very_wet', () => {
    return MoistureModel.getMoistureCondition(30, 18) === 'very_wet';
});

test('最优湿度下粘聚力修正系数为1', () => {
    const corrected = MoistureModel.getCorrectedSoilProps('loam', 18);
    return Math.abs(corrected.cohesion - SOIL_DATABASE.loam.baseCohesion) < 0.01;
});

test('偏离最优湿度时粘聚力增大', () => {
    const correctedDry = MoistureModel.getCorrectedSoilProps('loam', 10);
    const correctedWet = MoistureModel.getCorrectedSoilProps('loam', 26);
    return correctedDry.cohesion > SOIL_DATABASE.loam.baseCohesion && 
           correctedWet.cohesion > SOIL_DATABASE.loam.baseCohesion;
});

test('湿度修正返回完整的土壤属性', () => {
    const corrected = MoistureModel.getCorrectedSoilProps('loam', 18);
    return corrected.cohesion && corrected.friction && corrected.adhesion && 
           corrected.moistureCondition && corrected.moistureFactors;
});

console.log('');
console.log('⚙️  【模块4: 切削模型验证】');
console.log('');

test('角度18°时深度 > 角度40°时深度（壤土，500N，18%湿度）', () => {
    const depth18 = CuttingModel.calculatePlowDepth(500, 18, 'loam', 18).depth;
    const depth40 = CuttingModel.calculatePlowDepth(500, 40, 'loam', 18).depth;
    console.log(`  18°深度: ${depth18.toFixed(2)}cm, 40°深度: ${depth40.toFixed(2)}cm`);
    return depth18 > depth40 && depth18 > 0 && depth40 > 0;
});

test('角度过小时(10°)深度较小', () => {
    const depth10 = CuttingModel.calculatePlowDepth(500, 10, 'loam', 18).depth;
    const depth18 = CuttingModel.calculatePlowDepth(500, 18, 'loam', 18).depth;
    console.log(`  10°深度: ${depth10.toFixed(2)}cm, 18°深度: ${depth18.toFixed(2)}cm`);
    return depth10 < depth18;
});

test('切削阻力包含穿透阻力和切削阻力分量', () => {
    const result = CuttingModel.calculatePlowDepth(500, 25, 'loam', 18);
    return result.cuttingComponents && 
           result.cuttingComponents.penetrationResistance && 
           result.cuttingComponents.cuttingResistance;
});

test('牵引阻力包含切削、摩擦、翻土、粘附分量', () => {
    const result = CuttingModel.calculateTractionResistance(5, 25, 'loam', 18);
    return result.components && 
           result.components.cuttingResistance && 
           result.components.frictionForce && 
           result.components.turningMoment && 
           result.components.adhesionForce;
});

test('湿度增大时牵引阻力增大', () => {
    const resOptimal = CuttingModel.calculateTractionResistance(5, 25, 'loam', 18).resistance;
    const resWet = CuttingModel.calculateTractionResistance(5, 25, 'loam', 30).resistance;
    console.log(`  最优湿度阻力: ${resOptimal.toFixed(0)}N, 过湿阻力: ${resWet.toFixed(0)}N`);
    return resWet > resOptimal;
});

test('拉力增大时深度增大', () => {
    const depthLow = CuttingModel.calculatePlowDepth(300, 25, 'loam', 18).depth;
    const depthHigh = CuttingModel.calculatePlowDepth(800, 25, 'loam', 18).depth;
    console.log(`  300N深度: ${depthLow.toFixed(2)}cm, 800N深度: ${depthHigh.toFixed(2)}cm`);
    return depthHigh > depthLow;
});

console.log('');
console.log('📐 【模块5: 沟形几何模型验证】');
console.log('');

test('沟形几何包含完整的9个参数', () => {
    const geo = FurrowGeometryModel.calculateFurrowGeometry(5, 25, 'loam');
    const required = ['angle', 'depth', 'width', 'crossSectionArea', 'turningRate', 
                      'roughness', 'soilVolume', 'sideSlope', 'perimeter', 'qualityIndex'];
    return required.every(key => geo[key] !== undefined);
});

test('角度增大时翻土率提高', () => {
    const geo15 = FurrowGeometryModel.calculateFurrowGeometry(5, 15, 'loam');
    const geo35 = FurrowGeometryModel.calculateFurrowGeometry(5, 35, 'loam');
    console.log(`  15°翻土率: ${(geo15.turningRate*100).toFixed(1)}%, 35°翻土率: ${(geo35.turningRate*100).toFixed(1)}%`);
    return geo35.turningRate > geo15.turningRate;
});

test('深度增大时土方量增大', () => {
    const geoShallow = FurrowGeometryModel.calculateFurrowGeometry(3, 25, 'loam');
    const geoDeep = FurrowGeometryModel.calculateFurrowGeometry(8, 25, 'loam');
    console.log(`  3cm土方量: ${geoShallow.soilVolume}m³/m, 8cm土方量: ${geoDeep.soilVolume}m³/m`);
    return geoDeep.soilVolume > geoShallow.soilVolume;
});

test('质量指数 = 翻土率*0.5 + 平整度*0.3 + 相对深度*0.2', () => {
    const geo = FurrowGeometryModel.calculateFurrowGeometry(5, 25, 'loam');
    const expected = geo.turningRate * 0.5 + (1 - geo.roughness) * 0.3 + (5/25) * 0.2;
    return Math.abs(geo.qualityIndex - expected) < 0.01;
});

test('按角度存储和读取沟形数据', () => {
    const storage = FurrowGeometryModel.createFurrowStorage();
    const geo = FurrowGeometryModel.calculateFurrowGeometry(5, 25, 'loam');
    FurrowGeometryModel.storeFurrowByAngle(storage, 25, geo, { test: true });
    const retrieved = FurrowGeometryModel.getLatestFurrowByAngle(storage, 25);
    return retrieved && retrieved.depth === 5 && retrieved.angle === 25;
});

test('获取角度-深度曲线', () => {
    const session = new AncientTillingSession();
    [15, 20, 25, 30, 35].forEach(angle => {
        session.setAngle(angle);
        session.compute();
    });
    const curve = session.getAngleDepthCurve();
    return curve.length === 5 && curve.every(p => typeof p.angle === 'number' && typeof p.depth === 'number');
});

test('导出和导入沟形数据', () => {
    const storage = FurrowGeometryModel.createFurrowStorage();
    const geo = FurrowGeometryModel.calculateFurrowGeometry(5, 25, 'loam');
    FurrowGeometryModel.storeFurrowByAngle(storage, 25, geo);
    const exported = FurrowGeometryModel.exportFurrowsForStorage(storage);
    const imported = FurrowGeometryModel.importFurrowsFromStorage(exported);
    const retrieved = FurrowGeometryModel.getLatestFurrowByAngle(imported, 25);
    return retrieved && retrieved.depth === 5;
});

console.log('');
console.log('🤖 【模块6: 耕作计算器验证】');
console.log('');

test('速度计算: 阻力大于拉力时速度为0', () => {
    return TillageCalculator.calculateSpeed(300, 500) === 0;
});

test('速度计算: 阻力小于拉力时速度大于0', () => {
    return TillageCalculator.calculateSpeed(500, 300) > 0;
});

test('推荐犁具: 给出3种犁具的推荐排序', () => {
    const recs = TillageCalculator.getAncientPlowRecommendation('loam', 18, 500);
    return recs.length === 3 && recs[0].qualityIndex >= recs[1].qualityIndex;
});

console.log('');
console.log('📋 【模块7: 耕作会话管理验证】');
console.log('');

test('创建耕作会话', () => {
    const session = new AncientTillingSession({
        plowType: 'tang_plow',
        soilType: 'loam',
        moisture: 18,
        animalForce: 500,
        currentAngle: 25
    });
    return session.plowType === 'tang_plow' && session.soilType === 'loam' && 
           session.moisture === 18 && session.animalForce === 500;
});

test('修改会话参数后计算返回正确结果', () => {
    const session = new AncientTillingSession();
    session.setAngle(25);
    session.setMoisture(18);
    session.setSoilType('loam');
    session.setAnimalForce(500);
    const result = session.compute();
    return result.angle === 25 && result.moisture === 18 && 
           result.force === 500 && result.depth > 0;
});

test('会话记录累积', () => {
    const session = new AncientTillingSession();
    session.compute();
    session.compute();
    session.compute();
    return session.tillageRecords.length === 3;
});

test('按角度获取历史沟形', () => {
    const session = new AncientTillingSession();
    session.setAngle(25);
    session.compute();
    session.setAngle(30);
    session.compute();
    const furrows25 = session.getFurrowsByAngle(25);
    const furrows30 = session.getFurrowsByAngle(30);
    return furrows25.length === 1 && furrows30.length === 1;
});

test('保存参数返回完整数据', () => {
    const session = new AncientTillingSession();
    session.compute();
    const param = session.saveParameter();
    return param.plow_angle && param.plow_depth && param.traction_resistance && 
           param.furrow_geometry && param.cutting_components && param.resistance_components;
});

test('导出和导入会话', () => {
    const session1 = new AncientTillingSession({ id: 'test-123' });
    session1.setAngle(25);
    session1.compute();
    session1.saveParameter();
    
    const exported = session1.exportForBackend();
    const session2 = AncientTillingSession.importFromBackend(exported);
    
    return session2.id === 'test-123' && 
           session2.getAllFurrows().length === 1 &&
           session2.parameters.length === 1;
});

console.log('');
console.log('🔗 【模块8: 综合集成验证】');
console.log('');

test('完整耕作流程: 设置参数→计算→存储→查询→导出', () => {
    const session = new AncientTillingSession({ plowType: 'tang_plow' });
    
    const angles = [18, 22, 25, 28, 32];
    for (const angle of angles) {
        session.setAngle(angle);
        session.compute();
        session.saveParameter();
    }
    
    const furrows = session.getAllFurrows();
    const curve = session.getAngleDepthCurve();
    const params = session.parameters;
    const exported = session.exportForBackend();
    
    return furrows.length === angles.length && 
           curve.length === angles.length &&
           params.length === angles.length &&
           exported.session.recordCount === angles.length &&
           Object.keys(exported.furrows).length === angles.length;
});

test('不同土壤类型的深度排序: 砂质土 > 壤土 > 粘质土 > 重粘土', () => {
    const session = new AncientTillingSession();
    session.setAngle(25);
    session.setAnimalForce(600);
    
    const depths = {};
    for (const type of ['sandy', 'loam', 'clay', 'heavy']) {
        session.setSoilType(type);
        const result = session.compute();
        depths[type] = result.depth;
    }
    
    console.log(`  深度: 砂质土=${depths.sandy.toFixed(1)}cm, 壤土=${depths.loam.toFixed(1)}cm, 粘质土=${depths.clay.toFixed(1)}cm, 重粘土=${depths.heavy.toFixed(1)}cm`);
    return depths.sandy > depths.loam && depths.loam > depths.clay && depths.clay > depths.heavy;
});

test('角度-深度曲线呈现先增后减趋势（峰值在20-25°）', () => {
    const session = new AncientTillingSession();
    session.setAnimalForce(600);
    
    const angles = [10, 15, 18, 20, 22, 25, 30, 35, 40, 45];
    for (const angle of angles) {
        session.setAngle(angle);
        session.compute();
    }
    
    const curve = session.getAngleDepthCurve();
    const maxDepth = Math.max(...curve.map(p => p.depth));
    const maxAngle = curve.find(p => p.depth === maxDepth).angle;
    
    console.log(`  最大深度 ${maxDepth.toFixed(2)}cm 出现在 ${maxAngle}°`);
    
    const increasing = curve.slice(0, curve.findIndex(p => p.angle === maxAngle));
    const decreasing = curve.slice(curve.findIndex(p => p.angle === maxAngle));
    
    let incOk = true, decOk = true;
    for (let i = 1; i < increasing.length; i++) {
        if (increasing[i].depth < increasing[i-1].depth - 0.1) incOk = false;
    }
    for (let i = 1; i < decreasing.length; i++) {
        if (decreasing[i].depth > decreasing[i-1].depth + 0.1) decOk = false;
    }
    
    return maxAngle >= 18 && maxAngle <= 28 && incOk && decOk;
});

console.log('');
console.log('📊 【角度-深度曲线数据】');
console.log('');

const demoSession = new AncientTillingSession({ animalForce: 600, soilType: 'loam', moisture: 18 });
const demoAngles = [10, 15, 18, 20, 22, 25, 30, 35, 40, 45];
for (const angle of demoAngles) {
    demoSession.setAngle(angle);
    const r = demoSession.compute();
    demoSession.saveParameter();
    console.log(`  ${angle}° → 深度: ${r.depth.toFixed(2)}cm, 阻力: ${r.resistance.toFixed(0)}N, 翻土率: ${(r.geometry.turningRate*100).toFixed(1)}%`);
}

const demoCurve = demoSession.getAngleDepthCurve();
console.log('');
console.log('  角度-深度曲线:', demoCurve.map(p => `${p.angle}°:${p.depth.toFixed(1)}cm`).join(' → '));

console.log('');
console.log('='.repeat(80));
console.log(allPassed ? '✅ 所有测试通过！古代耕作框架验证成功！' : '❌ 部分测试失败，请检查代码');
console.log('='.repeat(80));

console.log('');
console.log('📁 生成的测试数据可通过以下API查询:');
console.log('  GET /api/furrows/by-angle/25 → 查询25°的所有沟形记录');
console.log('  GET /api/furrows/angle-depth-curve → 获取角度-深度曲线');
console.log('  GET /api/furrows/all → 获取所有沟形数据');
console.log('  POST /api/sessions → 保存完整耕作会话');
console.log('');

if (allPassed) {
    process.exit(0);
} else {
    process.exit(1);
}
