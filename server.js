const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

const DATA_DIR = path.join(__dirname, 'data');
const PARAMETERS_FILE = path.join(DATA_DIR, 'parameters.json');
const SNAPSHOTS_FILE = path.join(DATA_DIR, 'snapshots.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const FURROW_ANGLE_FILE = path.join(DATA_DIR, 'furrow_by_angle.json');
const ANALYSIS_FILE = path.join(DATA_DIR, 'analysis_records.json');

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const ANCIENT_PLOW_DATABASE = {
    huangdi_plow: {
        id: 'huangdi_plow',
        name: '黄帝犁',
        dynasty: '上古时期',
        year: '约公元前2600年',
        inventor: '黄帝（传说）',
        description: '传说中黄帝时期的原始直辕犁，结构简单，只能破土，翻土能力有限',
        features: ['直辕', '单铧', '无犁壁', '人力牵引'],
        material: '木石复合',
        plowWeight: 15,
        shareAngle: { min: 15, max: 25, optimal: 22 },
        depthRange: { min: 2, max: 8 },
        efficiency: 0.65,
        draftCoefficient: 1.3,
        turningEfficiency: 0.4,
        historicalContext: '新石器时代晚期，农业初步发展，主要依靠人力耕作',
        culturalSignificance: '标志着中国农耕文明的开端',
        visualStyle: { shareWidth: 30, shareHeight: 45, color: '#8B4513' }
    },
    xia_plow: {
        id: 'xia_plow',
        name: '夏代犁',
        dynasty: '夏代',
        year: '约公元前2070-1600年',
        inventor: '未知',
        description: '夏代青铜冶铸技术出现，犁铧开始使用青铜部件',
        features: ['直辕', '青铜铧冠', '浅耕为主'],
        material: '木铜复合',
        plowWeight: 18,
        shareAngle: { min: 16, max: 28, optimal: 23 },
        depthRange: { min: 3, max: 10 },
        efficiency: 0.70,
        draftCoefficient: 1.2,
        turningEfficiency: 0.45,
        historicalContext: '青铜时代初期，农具开始金属化',
        culturalSignificance: '奴隶制社会农业生产的主要工具',
        visualStyle: { shareWidth: 32, shareHeight: 48, color: '#CD853F' }
    },
    zhou_plow: {
        id: 'zhou_plow',
        name: '周代犁',
        dynasty: '周代',
        year: '约公元前1046-256年',
        inventor: '未知',
        description: '周代铁器开始普及，牛耕出现，犁耕技术显著进步',
        features: ['直辕', '铁铧', '牛耕', '双牛牵引'],
        material: '木铁复合',
        plowWeight: 22,
        shareAngle: { min: 17, max: 30, optimal: 24 },
        depthRange: { min: 4, max: 12 },
        efficiency: 0.75,
        draftCoefficient: 1.1,
        turningEfficiency: 0.5,
        historicalContext: '春秋战国时期铁器普及，牛耕技术成熟',
        culturalSignificance: '推动了井田制的发展',
        visualStyle: { shareWidth: 35, shareHeight: 50, color: '#A0522D' }
    },
    han_plow: {
        id: 'han_plow',
        name: '汉代直辕犁',
        dynasty: '汉代',
        year: '公元前206年-公元220年',
        inventor: '赵过（推广）',
        description: '汉代直辕犁，已具备基本翻土功能，耦耕法推广',
        features: ['直辕', '犁壁', '耦犁', '二牛抬杠'],
        material: '木铁复合',
        plowWeight: 28,
        shareAngle: { min: 18, max: 35, optimal: 25 },
        depthRange: { min: 5, max: 15 },
        efficiency: 0.85,
        draftCoefficient: 1.0,
        turningEfficiency: 0.65,
        historicalContext: '汉代农业大发展，代田法、区田法出现',
        culturalSignificance: '奠定了中国传统犁耕技术基础',
        visualStyle: { shareWidth: 38, shareHeight: 55, color: '#8B4513' }
    },
    wei_jin_plow: {
        id: 'wei_jin_plow',
        name: '魏晋犁',
        dynasty: '魏晋南北朝',
        year: '公元220-589年',
        inventor: '未知',
        description: '魏晋南北朝时期犁耕技术继续发展，为曲辕犁出现奠定基础',
        features: ['直辕向曲辕过渡', '犁架改进', '深耕能力增强'],
        material: '木铁复合',
        plowWeight: 30,
        shareAngle: { min: 15, max: 38, optimal: 23 },
        depthRange: { min: 5, max: 18 },
        efficiency: 0.88,
        draftCoefficient: 0.95,
        turningEfficiency: 0.7,
        historicalContext: '南北民族融合，农业技术交流频繁',
        culturalSignificance: '承上启下的重要时期',
        visualStyle: { shareWidth: 40, shareHeight: 58, color: '#654321' }
    },
    tang_plow: {
        id: 'tang_plow',
        name: '唐代曲辕犁',
        dynasty: '唐代',
        year: '公元618-907年',
        inventor: '江东地区（发明地）',
        description: '唐代曲辕犁，代表古代犁耕技术巅峰，结构完善，调节灵活',
        features: ['曲辕', '犁评', '犁建', '犁策', '一牛牵引'],
        material: '木铁复合',
        plowWeight: 35,
        shareAngle: { min: 10, max: 45, optimal: 20 },
        depthRange: { min: 6, max: 22 },
        efficiency: 0.95,
        draftCoefficient: 0.85,
        turningEfficiency: 0.85,
        historicalContext: '盛唐时期，江东地区农业高度发达',
        culturalSignificance: '中国传统犁耕技术的最高成就，沿用千年',
        visualStyle: { shareWidth: 42, shareHeight: 60, color: '#4A3728' }
    },
    song_plow: {
        id: 'song_plow',
        name: '宋代犁',
        dynasty: '宋代',
        year: '公元960-1279年',
        inventor: '未知',
        description: '宋代犁在曲辕犁基础上进一步细化，适应不同地区',
        features: ['曲辕改良', '地域化设计', '水田/旱地犁分化'],
        material: '木铁复合',
        plowWeight: 33,
        shareAngle: { min: 12, max: 42, optimal: 21 },
        depthRange: { min: 5, max: 20 },
        efficiency: 0.93,
        draftCoefficient: 0.88,
        turningEfficiency: 0.83,
        historicalContext: '宋代经济重心南移，江南水田农业高度发展',
        culturalSignificance: '传统犁耕技术的地域化发展',
        visualStyle: { shareWidth: 40, shareHeight: 58, color: '#5C4033' }
    },
    ming_qing_plow: {
        id: 'ming_qing_plow',
        name: '明清犁',
        dynasty: '明清',
        year: '公元1368-1911年',
        inventor: '未知',
        description: '明清时期犁耕技术集大成，品种繁多',
        features: ['品种繁多', '专业化', '地区适应性强'],
        material: '木铁复合',
        plowWeight: 32,
        shareAngle: { min: 10, max: 45, optimal: 22 },
        depthRange: { min: 4, max: 25 },
        efficiency: 0.92,
        draftCoefficient: 0.86,
        turningEfficiency: 0.82,
        historicalContext: '明清时期传统农业发展到顶峰',
        culturalSignificance: '传统犁耕技术的最终形态',
        visualStyle: { shareWidth: 44, shareHeight: 62, color: '#3E2723' }
    }
};

const SOIL_DATABASE = {
    sandy: { name: '砂质土', optimalMoisture: 12, cohesionBase: 5, type: 'light' },
    loam: { name: '壤土', optimalMoisture: 18, cohesionBase: 15, type: 'medium' },
    clay: { name: '粘质土', optimalMoisture: 22, cohesionBase: 30, type: 'heavy' },
    heavy: { name: '重粘土', optimalMoisture: 25, cohesionBase: 50, type: 'very_heavy' }
};

function readDataWithDefault(filePath, defaultValue) {
    try {
        if (fs.existsSync(filePath)) {
            const data = fs.readFileSync(filePath, 'utf8');
            return JSON.parse(data);
        }
    } catch (err) {
        console.error('读取数据失败:', err);
    }
    return defaultValue;
}

function readData(filePath) {
    try {
        if (fs.existsSync(filePath)) {
            const data = fs.readFileSync(filePath, 'utf8');
            return JSON.parse(data);
        }
    } catch (err) {
        console.error('读取数据失败:', err);
    }
    return [];
}

function writeData(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (err) {
        console.error('写入数据失败:', err);
        return false;
    }
}

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/api/parameters', (req, res) => {
    const parameters = readData(PARAMETERS_FILE);
    parameters.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(parameters.slice(0, 20));
});

app.post('/api/parameters', (req, res) => {
    try {
        const parameters = readData(PARAMETERS_FILE);
        const newParam = {
            id: req.body.id || Date.now(),
            session_id: req.body.session_id,
            plow_type: req.body.plow_type || 'tang_plow',
            plow_angle: req.body.plow_angle,
            animal_force: req.body.animal_force,
            soil_type: req.body.soil_type,
            soil_moisture: req.body.soil_moisture,
            plow_depth: req.body.plow_depth,
            traction_resistance: req.body.traction_resistance,
            furrow_geometry: req.body.furrow_geometry,
            cutting_components: req.body.cutting_components,
            resistance_components: req.body.resistance_components,
            created_at: req.body.created_at || new Date().toISOString()
        };
        parameters.push(newParam);
        writeData(PARAMETERS_FILE, parameters);
        
        if (req.body.furrow_geometry) {
            const furrowByAngle = readDataWithDefault(FURROW_ANGLE_FILE, {});
            const angleKey = req.body.plow_angle.toString();
            if (!furrowByAngle[angleKey]) {
                furrowByAngle[angleKey] = [];
            }
            furrowByAngle[angleKey].push({
                parameter_id: newParam.id,
                geometry: req.body.furrow_geometry,
                soil_type: req.body.soil_type,
                moisture: req.body.soil_moisture,
                force: req.body.animal_force,
                created_at: newParam.created_at
            });
            writeData(FURROW_ANGLE_FILE, furrowByAngle);
        }
        
        res.json(newParam);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/snapshots', (req, res) => {
    const snapshots = readData(SNAPSHOTS_FILE);
    snapshots.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(snapshots.slice(0, 10));
});

app.post('/api/snapshots', (req, res) => {
    try {
        const snapshots = readData(SNAPSHOTS_FILE);
        const newSnapshot = {
            id: Date.now(),
            parameter_id: req.body.parameter_id,
            soil_data: req.body.soil_data,
            plow_position: req.body.plow_position,
            created_at: new Date().toISOString()
        };
        snapshots.push(newSnapshot);
        writeData(SNAPSHOTS_FILE, snapshots);
        res.json(newSnapshot);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/furrows/by-angle/:angle', (req, res) => {
    try {
        const angle = parseFloat(req.params.angle);
        const furrowByAngle = readDataWithDefault(FURROW_ANGLE_FILE, {});
        const records = furrowByAngle[angle.toString()] || [];
        res.json({
            angle,
            count: records.length,
            records: records.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/furrows/all', (req, res) => {
    try {
        const furrowByAngle = readDataWithDefault(FURROW_ANGLE_FILE, {});
        const allRecords = [];
        for (const [angle, records] of Object.entries(furrowByAngle)) {
            for (const record of records) {
                allRecords.push({
                    angle: parseFloat(angle),
                    ...record
                });
            }
        }
        allRecords.sort((a, b) => a.angle - b.angle || new Date(b.created_at) - new Date(a.created_at));
        res.json({
            total: allRecords.length,
            angles: Object.keys(furrowByAngle).map(Number).sort((a, b) => a - b),
            records: allRecords
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/furrows/angle-depth-curve', (req, res) => {
    try {
        const { soil_type, moisture, force } = req.query;
        const furrowByAngle = readDataWithDefault(FURROW_ANGLE_FILE, {});
        const curve = [];
        
        for (const [angle, records] of Object.entries(furrowByAngle)) {
            let filtered = records;
            if (soil_type) {
                filtered = filtered.filter(r => r.soil_type === soil_type);
            }
            if (moisture) {
                filtered = filtered.filter(r => Math.abs(r.moisture - parseFloat(moisture)) <= 2);
            }
            if (force) {
                filtered = filtered.filter(r => Math.abs(r.force - parseFloat(force)) <= 50);
            }
            
            if (filtered.length > 0) {
                const avgDepth = filtered.reduce((sum, r) => sum + r.geometry.depth, 0) / filtered.length;
                const avgWidth = filtered.reduce((sum, r) => sum + r.geometry.width, 0) / filtered.length;
                const avgTurningRate = filtered.reduce((sum, r) => sum + r.geometry.turningRate, 0) / filtered.length;
                curve.push({
                    angle: parseFloat(angle),
                    avg_depth: parseFloat(avgDepth.toFixed(2)),
                    avg_width: parseFloat(avgWidth.toFixed(2)),
                    avg_turning_rate: parseFloat(avgTurningRate.toFixed(3)),
                    sample_count: filtered.length
                });
            }
        }
        
        curve.sort((a, b) => a.angle - b.angle);
        res.json({
            filters: { soil_type, moisture, force },
            curve
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/sessions', (req, res) => {
    try {
        const sessions = readDataWithDefault(SESSIONS_FILE, []);
        const newSession = {
            id: req.body.id || Date.now(),
            plow_type: req.body.plowType || 'tang_plow',
            start_time: req.body.startTime || new Date().toISOString(),
            end_time: req.body.endTime || null,
            record_count: req.body.recordCount || 0,
            furrows: req.body.furrows || {},
            parameters: req.body.parameters || [],
            created_at: new Date().toISOString()
        };
        sessions.push(newSession);
        writeData(SESSIONS_FILE, sessions);
        res.json(newSession);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/sessions', (req, res) => {
    try {
        const sessions = readDataWithDefault(SESSIONS_FILE, []);
        sessions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        res.json(sessions.slice(0, 10));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/sessions/:id', (req, res) => {
    try {
        const sessions = readDataWithDefault(SESSIONS_FILE, []);
        const session = sessions.find(s => s.id == req.params.id);
        if (!session) {
            return res.status(404).json({ error: '会话不存在' });
        }
        res.json(session);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/framework/soil-types', (req, res) => {
    res.json({
        sandy: { name: '砂质土', optimalMoisture: 12 },
        loam: { name: '壤土', optimalMoisture: 18 },
        clay: { name: '粘质土', optimalMoisture: 22 },
        heavy: { name: '重粘土', optimalMoisture: 25 }
    });
});

app.get('/api/framework/plow-types', (req, res) => {
    res.json({
        huangdi_plow: { name: '黄帝犁', dynasty: '上古', optimalAngle: 22 },
        xia_plow: { name: '夏代犁', dynasty: '夏代', optimalAngle: 23 },
        zhou_plow: { name: '周代犁', dynasty: '周代', optimalAngle: 24 },
        han_plow: { name: '汉代犁', dynasty: '汉代', optimalAngle: 25 },
        wei_jin_plow: { name: '魏晋犁', dynasty: '魏晋', optimalAngle: 23 },
        tang_plow: { name: '唐代曲辕犁', dynasty: '唐代', optimalAngle: 20 },
        song_plow: { name: '宋代犁', dynasty: '宋代', optimalAngle: 21 },
        ming_qing_plow: { name: '明清犁', dynasty: '明清', optimalAngle: 22 }
    });
});

app.get('/api/plows', (req, res) => {
    res.json(ANCIENT_PLOW_DATABASE);
});

app.get('/api/plows/:id', (req, res) => {
    const plow = ANCIENT_PLOW_DATABASE[req.params.id];
    if (!plow) {
        return res.status(404).json({ error: '犁具不存在' });
    }
    res.json(plow);
});

app.get('/api/plows/dynasty/:dynasty', (req, res) => {
    const dynasty = req.params.dynasty;
    const filtered = Object.values(ANCIENT_PLOW_DATABASE).filter(p => 
        p.dynasty.includes(dynasty)
    );
    res.json(filtered);
});

function calculateTillageAnalysis(params) {
    const { plow_type, plow_angle, animal_force, soil_type, soil_moisture, plow_depth, traction_resistance, speed, furrow_geometry } = params;
    
    const plow = ANCIENT_PLOW_DATABASE[plow_type] || ANCIENT_PLOW_DATABASE.tang_plow;
    const soil = SOIL_DATABASE[soil_type] || SOIL_DATABASE.loam;
    
    const workEfficiency = plow.efficiency * (plow_depth / 25);
    
    const moistureDeviation = Math.abs(soil_moisture - soil.optimalMoisture);
    const moistureEfficiency = Math.max(0.5, 1 - moistureDeviation * 0.05);
    
    const angleDiff = Math.abs(plow_angle - plow.shareAngle.optimal);
    const angleEfficiency = Math.max(0.6, 1 - angleDiff * 0.03);
    
    const overallEfficiency = parseFloat((workEfficiency * moistureEfficiency * angleEfficiency).toFixed(3));
    
    const effectiveForce = animal_force * overallEfficiency;
    const energyConsumption = traction_resistance * speed * 3600 / 1000;
    
    const depthRatio = plow_depth / plow.depthRange.max;
    const turningQuality = furrow_geometry ? 
        (furrow_geometry.turningRate || 0.7) : 0.7;
    
    const qualityScore = parseFloat((
        depthRatio * 0.3 + turningQuality * 0.4 + overallEfficiency * 0.3).toFixed(3));
    
    const suggestions = [];
    
    if (moistureDeviation > 5) {
        suggestions.push({
            type: 'moisture',
            level: 'warning',
            message: soil_moisture > soil.optimalMoisture ? 
                '土壤过湿，建议晾晒后再耕作' : 
                '土壤过干，建议灌溉后再耕作'
        });
    }
    
    if (angleDiff > 10) {
        suggestions.push({
            type: 'angle',
            level: 'info',
            message: plow_angle > plow.shareAngle.optimal ? 
                `犁铧角度偏大，建议调整至${plow.shareAngle.optimal}°附近以提高效率` : 
                `犁铧角度偏小，建议调整至${plow.shareAngle.optimal}°附近以增加深度`
        });
    }
    
    if (speed < 0.3) {
        suggestions.push({
            type: 'speed',
            level: 'warning',
            message: '前进速度较慢，可能是阻力过大或拉力不足'
        });
    }
    
    if (overallEfficiency >= 0.8) {
        suggestions.push({
            type: 'excellent',
            level: 'success',
            message: '当前耕作参数组合良好，效率较高'
        });
    }
    
    const comparison = Object.values(ANCIENT_PLOW_DATABASE).map(p => ({
        id: p.id,
        name: p.name,
        dynasty: p.dynasty,
        predictedDepth: p.efficiency * plow_depth / plow.efficiency,
        efficiencyDiff: p.efficiency - plow.efficiency
    }));
    
    return {
        plow_info: {
            id: plow.id,
            name: plow.name,
            dynasty: plow.dynasty,
            year: plow.year,
            features: plow.features
        },
        efficiency: {
            overall: overallEfficiency,
            work: parseFloat(workEfficiency.toFixed(3)),
            moisture: parseFloat(moistureEfficiency.toFixed(3)),
            angle: parseFloat(angleEfficiency.toFixed(3))
        },
        energy: {
            effective_force: parseFloat(effectiveForce.toFixed(1)),
            consumption_per_hour: parseFloat(energyConsumption.toFixed(2)),
            traction_resistance: traction_resistance
        },
        quality: {
            score: qualityScore,
            turning_quality: turningQuality,
            depth_ratio: parseFloat(depthRatio.toFixed(3))
        },
        suggestions,
        plow_comparison: comparison
    };
}

app.post('/api/analysis/tillage', (req, res) => {
    try {
        const analysis = calculateTillageAnalysis(req.body);
        const analysisRecords = readDataWithDefault(ANALYSIS_FILE, []);
        analysisRecords.push({
            id: Date.now(),
            ...analysis,
            parameters: req.body,
            created_at: new Date().toISOString()
        });
        writeData(ANALYSIS_FILE, analysisRecords);
        res.json(analysis);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/analysis/history', (req, res) => {
    try {
        const analysisRecords = readDataWithDefault(ANALYSIS_FILE, []);
        analysisRecords.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        res.json(analysisRecords.slice(0, 20));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/analysis/compare-plows', (req, res) => {
    try {
        const { soil_type, moisture, force, angle } = req.query;
        
        const results = Object.entries(ANCIENT_PLOW_DATABASE).map(([id, plow]) => {
            const angleToUse = angle ? parseFloat(angle) : plow.shareAngle.optimal;
            
            return {
                plow_id: id,
                plow_name: plow.name,
                dynasty: plow.dynasty,
                angle: angleToUse,
                efficiency: plow.efficiency,
                draft_coefficient: plow.draftCoefficient
            };
        });
        
        res.json({
            filters: { soil_type, moisture, force, angle },
            results: results.sort((a, b) => b.efficiency - a.efficiency)
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/analysis/evolution', (req, res) => {
    const evolution = Object.values(ANCIENT_PLOW_DATABASE)
        .sort((a, b) => a.year.localeCompare(b.year))
        .map(plow => ({
            period: plow.dynasty,
            year: plow.year,
            name: plow.name,
            efficiency: plow.efficiency,
            depth_max: plow.depthRange.max,
            turning_efficiency: plow.turningEfficiency,
            features: plow.features
        }));
    
    res.json({
        title: '中国古代犁耕技术演进',
        evolution
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`古代畜力犁地模拟服务器运行在 http://localhost:${PORT}`);
    console.log('API端点:');
    console.log('');
    console.log('【参数管理】');
    console.log('  GET  /api/parameters - 获取参数记录');
    console.log('  POST /api/parameters - 保存参数记录');
    console.log('');
    console.log('【沟形数据】');
    console.log('  GET  /api/furrows/by-angle/:angle - 按角度查询沟形');
    console.log('  GET  /api/furrows/all - 获取所有沟形数据');
    console.log('  GET  /api/furrows/angle-depth-curve - 获取角度-深度曲线');
    console.log('');
    console.log('【会话管理】');
    console.log('  GET  /api/sessions - 获取耕作会话');
    console.log('  POST /api/sessions - 保存耕作会话');
    console.log('');
    console.log('【古代农具数据库】');
    console.log('  GET  /api/plows - 获取所有犁具数据');
    console.log('  GET  /api/plows/:id - 获取单个犁具详情');
    console.log('  GET  /api/plows/dynasty/:dynasty - 按朝代查询犁具');
    console.log('');
    console.log('【耕作分析】');
    console.log('  POST /api/analysis/tillage - 耕作效率分析');
    console.log('  GET  /api/analysis/history - 获取分析历史');
    console.log('  GET  /api/analysis/compare-plows - 犁具对比分析');
    console.log('  GET  /api/analysis/evolution - 犁耕技术演进');
    console.log('');
    console.log('【框架元数据】');
    console.log('  GET  /api/framework/soil-types - 获取土壤类型');
    console.log('  GET  /api/framework/plow-types - 获取犁具类型概览');
});
