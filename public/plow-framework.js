const AncientPlowFramework = (function() {
    const PLOW_WIDTH = 40;
    const GRAVITY = 9.8;
    
    const SOIL_DATABASE = {
        sandy: {
            id: 'sandy',
            name: '砂质土',
            dynasty: '通用',
            baseCohesion: 5,
            baseFriction: 0.3,
            baseDensity: 1.5,
            baseAdhesion: 2,
            baseWidth: 35,
            optimalMoisture: 12,
            moistureSensitivity: { cohesion: 0.02, friction: 0.01, adhesion: 0.05 },
            cuttingCharacteristics: { hardness: 0.6, plasticity: 0.2, porosity: 0.4 }
        },
        loam: {
            id: 'loam',
            name: '壤土',
            dynasty: '通用',
            baseCohesion: 15,
            baseFriction: 0.4,
            baseDensity: 1.7,
            baseAdhesion: 5,
            baseWidth: 40,
            optimalMoisture: 18,
            moistureSensitivity: { cohesion: 0.04, friction: 0.02, adhesion: 0.08 },
            cuttingCharacteristics: { hardness: 0.8, plasticity: 0.5, porosity: 0.3 }
        },
        clay: {
            id: 'clay',
            name: '粘质土',
            dynasty: '通用',
            baseCohesion: 30,
            baseFriction: 0.5,
            baseDensity: 1.8,
            baseAdhesion: 10,
            baseWidth: 42,
            optimalMoisture: 22,
            moistureSensitivity: { cohesion: 0.08, friction: 0.03, adhesion: 0.12 },
            cuttingCharacteristics: { hardness: 1.0, plasticity: 0.8, porosity: 0.2 }
        },
        heavy: {
            id: 'heavy',
            name: '重粘土',
            dynasty: '通用',
            baseCohesion: 50,
            baseFriction: 0.6,
            baseDensity: 2.0,
            baseAdhesion: 15,
            baseWidth: 45,
            optimalMoisture: 25,
            moistureSensitivity: { cohesion: 0.12, friction: 0.05, adhesion: 0.18 },
            cuttingCharacteristics: { hardness: 1.2, plasticity: 0.9, porosity: 0.1 }
        }
    };
    
    const ANCIENT_PLOW_TYPES = {
        huangdi_plow: {
            name: '黄帝犁',
            dynasty: '上古',
            angleRange: { min: 15, max: 30, optimal: 22 },
            depthRange: { min: 2, max: 12 },
            efficiency: 0.75,
            description: '传说中黄帝时期的原始直辕犁'
        },
        han_plow: {
            name: '汉代犁',
            dynasty: '汉代',
            angleRange: { min: 18, max: 35, optimal: 25 },
            depthRange: { min: 3, max: 15 },
            efficiency: 0.85,
            description: '汉代直辕犁，已具备基本翻土功能'
        },
        tang_plow: {
            name: '唐代曲辕犁',
            dynasty: '唐代',
            angleRange: { min: 10, max: 45, optimal: 20 },
            depthRange: { min: 4, max: 20 },
            efficiency: 0.95,
            description: '唐代曲辕犁，代表古代犁耕技术巅峰'
        }
    };
    
    class MoistureModel {
        static calculateMoistureFactor(moisture, optimalMoisture, sensitivity) {
            const moistureDiff = moisture - optimalMoisture;
            const absMoistureDiff = Math.abs(moistureDiff);
            const baseFactor = Math.pow(1 + absMoistureDiff * 0.12, 2);
            
            let cohesionMult, adhesionMult;
            if (moistureDiff >= 0) {
                cohesionMult = 1 + sensitivity.cohesion * moistureDiff * 2;
                adhesionMult = 1 + sensitivity.adhesion * moistureDiff * 2;
            } else {
                cohesionMult = 1 + sensitivity.cohesion * absMoistureDiff * 1.5;
                adhesionMult = 1 + sensitivity.adhesion * absMoistureDiff * 0.8;
            }
            
            return {
                moistureDiff,
                absMoistureDiff,
                baseFactor,
                cohesionMult,
                adhesionMult,
                frictionMult: 1 + sensitivity.friction * absMoistureDiff * 2.5
            };
        }
        
        static getCorrectedSoilProps(soilType, moisture) {
            const soil = SOIL_DATABASE[soilType];
            const factors = this.calculateMoistureFactor(
                moisture, 
                soil.optimalMoisture, 
                soil.moistureSensitivity
            );
            
            return {
                ...soil,
                currentMoisture: moisture,
                cohesion: soil.baseCohesion * factors.baseFactor * factors.cohesionMult,
                friction: soil.baseFriction * factors.frictionMult,
                adhesion: soil.baseAdhesion * factors.baseFactor * factors.adhesionMult,
                moistureFactors: factors,
                moistureCondition: this.getMoistureCondition(moisture, soil.optimalMoisture)
            };
        }
        
        static getMoistureCondition(moisture, optimal) {
            const diff = moisture - optimal;
            if (Math.abs(diff) <= 2) return 'optimal';
            if (diff < -5) return 'very_dry';
            if (diff < 0) return 'slightly_dry';
            if (diff <= 5) return 'slightly_wet';
            return 'very_wet';
        }
    }
    
    class CuttingModel {
        static calculateAnglePenalty(angle, optimalAngle = 20) {
            return 1 + Math.max(0, angle - optimalAngle) * 0.08;
        }
        
        static calculateVerticalForce(force, angle) {
            return force * Math.sin((angle * Math.PI) / 180);
        }
        
        static calculateHorizontalForce(force, angle) {
            return force * Math.cos((angle * Math.PI) / 180);
        }
        
        static calculatePenetrationResistance(correctedSoil, anglePenalty, plowWidth) {
            const effectiveArea = plowWidth * 0.01;
            return (correctedSoil.cohesion + correctedSoil.adhesion) * anglePenalty * 0.6 * effectiveArea * 12;
        }
        
        static calculateCuttingResistance(correctedSoil, angle, plowWidth) {
            const angleRad = (angle * Math.PI) / 180;
            const effectiveArea = plowWidth * 0.01;
            return correctedSoil.cohesion * Math.sin(angleRad) * 1.2 * effectiveArea * 6;
        }
        
        static calculatePlowDepth(force, angle, soilType, moisture, plowWidth = PLOW_WIDTH) {
            const correctedSoil = MoistureModel.getCorrectedSoilProps(soilType, moisture);
            const angleRad = (angle * Math.PI) / 180;
            const anglePenalty = this.calculateAnglePenalty(angle);
            const verticalForce = this.calculateVerticalForce(force, angle);
            
            const penetrationResistance = this.calculatePenetrationResistance(correctedSoil, anglePenalty, plowWidth);
            const cuttingResistance = this.calculateCuttingResistance(correctedSoil, angle, plowWidth);
            const totalResistance = penetrationResistance + cuttingResistance;
            
            const effectiveArea = plowWidth * 0.01;
            const depth = (verticalForce - totalResistance) / 
                         (correctedSoil.baseDensity * 120 * effectiveArea * GRAVITY * anglePenalty);
            
            return {
                depth: Math.max(0, Math.min(depth * 10, 25)),
                correctedSoil,
                verticalForce,
                totalResistance,
                anglePenalty,
                cuttingComponents: {
                    penetrationResistance,
                    cuttingResistance
                }
            };
        }
        
        static calculateTractionResistance(depth, angle, soilType, moisture, plowWidth = PLOW_WIDTH) {
            if (depth <= 0) return { resistance: 0, components: {} };
            
            const correctedSoil = MoistureModel.getCorrectedSoilProps(soilType, moisture);
            const angleRad = (angle * Math.PI) / 180;
            const cuttingArea = depth * plowWidth * 0.01;
            
            const cuttingResistance = correctedSoil.cohesion * cuttingArea * 18 * (1 + 0.6 * Math.sin(angleRad));
            const frictionForce = correctedSoil.friction * correctedSoil.baseDensity * 120 * GRAVITY * cuttingArea * depth * 0.35;
            const turningMoment = Math.sin(angleRad) * depth * 35 * (1 + 0.3 * Math.cos(angleRad));
            const adhesionForce = correctedSoil.adhesion * plowWidth * depth * 0.25;
            
            return {
                resistance: cuttingResistance + frictionForce + turningMoment + adhesionForce,
                components: {
                    cuttingResistance,
                    frictionForce,
                    turningMoment,
                    adhesionForce
                },
                correctedSoil
            };
        }
    }
    
    class FurrowGeometryModel {
        static calculateFurrowGeometry(depth, angle, soilType) {
            const soil = SOIL_DATABASE[soilType];
            const angleRad = (angle * Math.PI) / 180;
            
            const width = soil.baseWidth * (1 + 0.3 * Math.cos(angleRad));
            const crossSectionArea = (depth * width) / 2 * (1 + 0.2 * Math.sin(angleRad));
            const turningRate = Math.min(0.95, 0.5 + 0.5 * Math.sin(angleRad));
            const roughness = 0.1 + 0.3 * (1 - turningRate) + 0.2 * (depth / 25);
            const sideSlope = depth / (width / 2);
            const perimeter = 2 * Math.sqrt(Math.pow(width / 2, 2) + Math.pow(depth, 2)) + width;
            
            return {
                angle: angle,
                depth: parseFloat(depth.toFixed(2)),
                width: parseFloat(width.toFixed(2)),
                crossSectionArea: parseFloat(crossSectionArea.toFixed(2)),
                turningRate: parseFloat(turningRate.toFixed(3)),
                roughness: parseFloat(roughness.toFixed(3)),
                soilVolume: parseFloat((crossSectionArea * 0.0001).toFixed(4)),
                sideSlope: parseFloat(sideSlope.toFixed(3)),
                perimeter: parseFloat(perimeter.toFixed(2)),
                soilType: soilType,
                soilName: soil.name,
                qualityIndex: parseFloat((turningRate * 0.5 + (1 - roughness) * 0.3 + (depth / 25) * 0.2).toFixed(3))
            };
        }
        
        static createFurrowStorage() {
            return new Map();
        }
        
        static storeFurrowByAngle(storage, angle, geometry, metadata = {}) {
            const key = angle.toString();
            if (!storage.has(key)) {
                storage.set(key, []);
            }
            storage.get(key).push({
                ...geometry,
                timestamp: Date.now(),
                metadata
            });
        }
        
        static getFurrowsByAngle(storage, angle) {
            return storage.get(angle.toString()) || [];
        }
        
        static getLatestFurrowByAngle(storage, angle) {
            const records = storage.get(angle.toString());
            return records ? records[records.length - 1] : null;
        }
        
        static getAllFurrows(storage) {
            const all = [];
            for (const [angle, records] of storage.entries()) {
                for (const record of records) {
                    all.push({ angle: parseFloat(angle), ...record });
                }
            }
            return all.sort((a, b) => a.angle - b.angle);
        }
        
        static exportFurrowsForStorage(storage) {
            const data = {};
            for (const [angle, records] of storage.entries()) {
                data[angle] = records.map(r => ({
                    ...r,
                    timestamp: new Date(r.timestamp).toISOString()
                }));
            }
            return data;
        }
        
        static importFurrowsFromStorage(data) {
            const storage = this.createFurrowStorage();
            for (const [angle, records] of Object.entries(data)) {
                storage.set(angle, records.map(r => ({
                    ...r,
                    timestamp: new Date(r.timestamp).getTime()
                })));
            }
            return storage;
        }
    }
    
    class TillageCalculator {
        static calculateSpeed(force, resistance, mass = 50) {
            if (resistance >= force) return 0;
            const netForce = force - resistance;
            const acceleration = netForce / mass;
            return Math.min(acceleration * 0.1, 1.5);
        }
        
        static calculateEnergyConsumption(resistance, distance, efficiency = 0.7) {
            return resistance * distance / efficiency;
        }
        
        static calculateWorkEfficiency(depth, speed, resistance, force) {
            if (force === 0) return 0;
            const usefulWork = depth * speed * 100;
            const totalWork = force * speed;
            return usefulWork / totalWork;
        }
        
        static getAncientPlowRecommendation(soilType, moisture, force) {
            const soil = SOIL_DATABASE[soilType];
            const recommendations = [];
            
            for (const [key, plow] of Object.entries(ANCIENT_PLOW_TYPES)) {
                const depthResult = CuttingModel.calculatePlowDepth(
                    force, plow.angleRange.optimal, soilType, moisture
                );
                const resistanceResult = CuttingModel.calculateTractionResistance(
                    depthResult.depth, plow.angleRange.optimal, soilType, moisture
                );
                const speed = this.calculateSpeed(force, resistanceResult.resistance);
                const geometry = FurrowGeometryModel.calculateFurrowGeometry(
                    depthResult.depth, plow.angleRange.optimal, soilType
                );
                
                recommendations.push({
                    plowType: key,
                    plowName: plow.name,
                    dynasty: plow.dynasty,
                    optimalAngle: plow.angleRange.optimal,
                    expectedDepth: depthResult.depth,
                    expectedResistance: resistanceResult.resistance,
                    expectedSpeed: speed,
                    qualityIndex: geometry.qualityIndex,
                    description: plow.description
                });
            }
            
            return recommendations.sort((a, b) => b.qualityIndex - a.qualityIndex);
        }
    }
    
    class AncientTillingSession {
        constructor(options = {}) {
            this.id = options.id || Date.now();
            this.startTime = options.startTime || Date.now();
            this.plowType = options.plowType || 'tang_plow';
            this.soilType = options.soilType || 'loam';
            this.moisture = options.moisture || 18;
            this.animalForce = options.animalForce || 500;
            this.currentAngle = options.currentAngle || 25;
            
            this.furrowStorage = FurrowGeometryModel.createFurrowStorage();
            this.tillageRecords = [];
            this.parameters = [];
        }
        
        setAngle(angle) {
            this.currentAngle = angle;
        }
        
        setMoisture(moisture) {
            this.moisture = moisture;
        }
        
        setSoilType(soilType) {
            this.soilType = soilType;
            if (SOIL_DATABASE[soilType]) {
                this.moisture = SOIL_DATABASE[soilType].optimalMoisture;
            }
        }
        
        setAnimalForce(force) {
            this.animalForce = force;
        }
        
        compute() {
            const depthResult = CuttingModel.calculatePlowDepth(
                this.animalForce, this.currentAngle, this.soilType, this.moisture
            );
            
            const resistanceResult = CuttingModel.calculateTractionResistance(
                depthResult.depth, this.currentAngle, this.soilType, this.moisture
            );
            
            const speed = TillageCalculator.calculateSpeed(
                this.animalForce, resistanceResult.resistance
            );
            
            const geometry = FurrowGeometryModel.calculateFurrowGeometry(
                depthResult.depth, this.currentAngle, this.soilType
            );
            
            FurrowGeometryModel.storeFurrowByAngle(
                this.furrowStorage, this.currentAngle, geometry,
                { moisture: this.moisture, force: this.animalForce }
            );
            
            const record = {
                timestamp: Date.now(),
                angle: this.currentAngle,
                moisture: this.moisture,
                force: this.animalForce,
                depth: depthResult.depth,
                resistance: resistanceResult.resistance,
                speed,
                geometry,
                depthComponents: depthResult,
                resistanceComponents: resistanceResult
            };
            
            this.tillageRecords.push(record);
            return record;
        }
        
        getFurrowsByAngle(angle) {
            return FurrowGeometryModel.getFurrowsByAngle(this.furrowStorage, angle);
        }
        
        getLatestFurrowByAngle(angle) {
            return FurrowGeometryModel.getLatestFurrowByAngle(this.furrowStorage, angle);
        }
        
        getAllFurrows() {
            return FurrowGeometryModel.getAllFurrows(this.furrowStorage);
        }
        
        getAngleDepthCurve() {
            const furrows = this.getAllFurrows();
            const uniqueAngles = [...new Set(furrows.map(f => f.angle))].sort((a, b) => a - b);
            return uniqueAngles.map(angle => {
                const latest = this.getLatestFurrowByAngle(angle);
                return { angle, depth: latest ? latest.depth : 0 };
            });
        }
        
        saveParameter(additionalData = {}) {
            const latest = this.tillageRecords[this.tillageRecords.length - 1];
            const param = {
                session_id: this.id,
                plow_type: this.plowType,
                plow_angle: this.currentAngle,
                animal_force: this.animalForce,
                soil_type: this.soilType,
                soil_moisture: this.moisture,
                plow_depth: latest.depth,
                traction_resistance: latest.resistance,
                furrow_geometry: latest.geometry,
                cutting_components: latest.depthComponents.cuttingComponents,
                resistance_components: latest.resistanceComponents.components,
                ...additionalData,
                created_at: new Date().toISOString()
            };
            this.parameters.push(param);
            return param;
        }
        
        exportForBackend() {
            return {
                session: {
                    id: this.id,
                    plowType: this.plowType,
                    startTime: new Date(this.startTime).toISOString(),
                    recordCount: this.tillageRecords.length
                },
                furrows: FurrowGeometryModel.exportFurrowsForStorage(this.furrowStorage),
                parameters: this.parameters
            };
        }
        
        static importFromBackend(data) {
            const session = new AncientTillingSession({
                id: data.session.id,
                plowType: data.session.plowType,
                startTime: new Date(data.session.startTime).getTime()
            });
            session.furrowStorage = FurrowGeometryModel.importFurrowsFromStorage(data.furrows);
            session.parameters = data.parameters || [];
            return session;
        }
    }
    
    return {
        SOIL_DATABASE,
        ANCIENT_PLOW_TYPES,
        MoistureModel,
        CuttingModel,
        FurrowGeometryModel,
        TillageCalculator,
        AncientTillingSession,
        PLOW_WIDTH,
        GRAVITY
    };
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AncientPlowFramework;
}
