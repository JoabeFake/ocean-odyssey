var islands = [];

var islandChunks = {};

var islandRegionSize = 450;
var islandChunkRadius = 1;

var minIslandDistance = 140;
var islandAttempts = 40;

var islandTypes = [
    "tropical",
    "rocky",
    "mountain",
    "mesa",
    "spire",
    "lowland"
];

function getIslandShape(type) {

    if (type === "tropical") {
        return {
            segments: 48,

            rings: [
                { radius: 1.00, height: 0.0, variation: 0.10 },
                { radius: 1.08, height: 0.2, variation: 0.08 },
                { radius: 1.02, height: 0.7, variation: 0.07 },
                { radius: 0.88, height: 1.2, variation: 0.06 },
                { radius: 0.72, height: 1.4, variation: 0.05 }
            ],

            colors: [
                [0.88, 0.76, 0.48],
                [0.88, 0.76, 0.48],
                [0.25, 0.48, 0.20],
                [0.18, 0.38, 0.15]
            ]
        };
    }

    if (type === "rocky") {
        return {
            segments: 40,

            rings: [
                { radius: 0.90, height: 0.0, variation: 0.28 },
                { radius: 1.00, height: 1.0, variation: 0.30 },
                { radius: 0.78, height: 2.0, variation: 0.32 },
                { radius: 0.92, height: 3.8, variation: 0.30 },
                { radius: 0.48, height: 5.0, variation: 0.35 }
            ],

            colors: [
                [0.55, 0.48, 0.38],
                [0.42, 0.40, 0.36],
                [0.34, 0.34, 0.32],
                [0.26, 0.27, 0.25]
            ]
        };
    }

    if (type === "mesa") {
        return {
            segments: 48,
            rings: [
                { radius: 1.00, height: 0.0, variation: 0.12 },
                { radius: 0.98, height: 0.5, variation: 0.10 },
                { radius: 0.88, height: 2.5, variation: 0.08 },
                { radius: 0.76, height: 5.0, variation: 0.06 },
                { radius: 0.72, height: 5.3, variation: 0.05 }
            ],
            colors: [
                [0.55, 0.43, 0.30],
                [0.48, 0.39, 0.29],
                [0.32, 0.38, 0.22],
                [0.25, 0.34, 0.18]
            ]
        };
    }

    if (type === "spire") {
        return {
            segments: 48,
            rings: [
                { radius: 0.85, height: 0.0, variation: 0.12 },
                { radius: 0.68, height: 2.0, variation: 0.15 },
                { radius: 0.48, height: 8.0, variation: 0.18 },
                { radius: 0.25, height: 18.0, variation: 0.20 },
                { radius: 0.08, height: 28.0, variation: 0.25 }
            ],
            colors: [
                [0.48, 0.44, 0.39],
                [0.39, 0.38, 0.36],
                [0.32, 0.33, 0.32],
                [0.70, 0.69, 0.65]
            ]
        };
    }

    if (type === "lowland") {
        return {
            segments: 48,
            rings: [
                { radius: 1.00, height: 0.0, variation: 0.08 },
                { radius: 1.08, height: 0.15, variation: 0.07 },
                { radius: 0.98, height: 0.4, variation: 0.06 },
                { radius: 0.78, height: 0.8, variation: 0.05 },
                { radius: 0.55, height: 1.0, variation: 0.04 }
            ],
            colors: [
                [0.88, 0.76, 0.48],
                [0.82, 0.72, 0.43],
                [0.30, 0.52, 0.23],
                [0.24, 0.43, 0.18]
            ]
        };
    }

    return {
        segments: 48,

        rings: [
            { radius: 0.85, height: -5.0, variation: 0.15 },
            { radius: 1.00, height: 1.5, variation: 0.17 },
            { radius: 0.88, height: 5.0, variation: 0.18 },
            { radius: 0.62, height: 10.0, variation: 0.22 },
            { radius: 0.40, height: 17.0, variation: 0.28 }
        ],

        colors: [
            [0.48, 0.42, 0.34],
            [0.36, 0.35, 0.33],
            [0.30, 0.31, 0.30],
            [0.72, 0.70, 0.66]
        ]
    };
}

// Gerador aleatório determinístico.
function createRandomGenerator(seed) {
    var value = seed >>> 0;

    return function() {
        value = (value * 1664525 + 1013904223) >>> 0;
        return value / 4294967296;
    };
}


function generateIslandConfigsForChunk(chunkX, chunkZ) {
    var seed = (chunkX * 73856093) ^ (chunkZ * 19349663);
    var random = createRandomGenerator(seed);

    var configs = [];

    var islandCount = 1 + Math.floor(random() * 3);

    for (var i = 0; i < islandCount; i++) {
        var accepted = false;

        for (var attempt = 0; attempt < islandAttempts; attempt++) {
            var x = (chunkX + random()) * islandRegionSize;
            var z = (chunkZ + random()) * islandRegionSize;

            var radius = 30 + random() * 35;
            var valid = true;

            // Verifica as regiões vizinhas.
            for (var cx = chunkX - 1; cx <= chunkX + 1; cx++) {
                for (var cz = chunkZ - 1; cz <= chunkZ + 1; cz++) {

                    // A própria região é verificada separadamente abaixo.
                    if (cx === chunkX && cz === chunkZ) {
                        continue;
                    }

                    var neighborSeed =
                        (cx * 73856093) ^ (cz * 19349663);

                    var neighborRandom =
                        createRandomGenerator(neighborSeed);

                    var neighborCount =
                        1 + Math.floor(neighborRandom() * 3);

                    for (var n = 0; n < neighborCount; n++) {
                        var nx = (cx + neighborRandom()) * islandRegionSize;
                        var nz = (cz + neighborRandom()) * islandRegionSize;

                        // Reproduz o tamanho e os demais sorteios
                        // da ilha vizinha para manter a sequência.
                        var neighborRadius =
                            30 + neighborRandom() * 35;

                        neighborRandom(); // tipo
                        neighborRandom(); // altura

                        var dx = x - nx;
                        var dz = z - nz;

                        var distanceSquared = dx * dx + dz * dz;

                        var requiredDistance =
                            radius +
                            neighborRadius +
                            minIslandDistance;

                        if (
                            distanceSquared <
                            requiredDistance * requiredDistance
                        ) {
                            valid = false;
                            break;
                        }
                    }

                    if (!valid) break;
                }

                if (!valid) break;
            }

            if (!valid) continue;

            // Verifica as ilhas já aceitas na região atual.
            for (var j = 0; j < configs.length; j++) {
                var dx = x - configs[j].position[0];
                var dz = z - configs[j].position[2];

                var distanceSquared = dx * dx + dz * dz;

                var requiredDistance =
                    radius +
                    configs[j].radius +
                    minIslandDistance;

                if (
                    distanceSquared <
                    requiredDistance * requiredDistance
                ) {
                    valid = false;
                    break;
                }
            }

            if (valid) {
                var typeIndex = Math.floor(random() * islandTypes.length);

                configs.push({
                    position: [x, 0, z],
                    radius: radius,
                    height: 15 + random() * 25,
                    type: islandTypes[typeIndex]
                });

                accepted = true;
                break;
            }
        }

        if (!accepted) {
            console.log(
                "Não foi possível posicionar uma ilha nesta tentativa."
            );
        }
    }

    return configs;
}


function updateIslandChunks(gl, shipPosition) {
    var centerX = Math.floor(
        shipPosition[0] / islandRegionSize
    );

    var centerZ = Math.floor(
        shipPosition[2] / islandRegionSize
    );

    // Carrega as regiões próximas.
    for (var x = centerX - islandChunkRadius;
         x <= centerX + islandChunkRadius; x++) {

        for (var z = centerZ - islandChunkRadius;
             z <= centerZ + islandChunkRadius; z++) {

            var key = x + "_" + z;

            // Só gera se ainda não estiver carregada.
            if (!islandChunks[key]) {
                var configs = generateIslandConfigsForChunk(x, z);
                var chunkIslands = [];

                configs.forEach(function(config) {
                    chunkIslands.push(createIsland(gl, config));
                });

                islandChunks[key] = {
                    x: x,
                    z: z,
                    islands: chunkIslands
                };

                console.log("Região de ilhas carregada:", key);
            }
        }
    }

    // Descarrega regiões distantes.
    Object.keys(islandChunks).forEach(function(key) {
        var chunk = islandChunks[key];

        var distanceX = Math.abs(chunk.x - centerX);
        var distanceZ = Math.abs(chunk.z - centerZ);

        if (
            distanceX > islandChunkRadius ||
            distanceZ > islandChunkRadius
        ) {
            chunk.islands.forEach(function(island) {
                gl.deleteBuffer(island.positionBuffer);
                gl.deleteBuffer(island.normalBuffer);
                gl.deleteBuffer(island.texCoordBuffer);
                gl.deleteBuffer(island.colorBuffer);
            });

            delete islandChunks[key];

            console.log("Região de ilhas descarregada:", key);
        }
    });

    // Atualiza a lista geral de ilhas ativas.
    islands = [];

    Object.keys(islandChunks).forEach(function(key) {
        islands.push(...islandChunks[key].islands);
    });
}

function getIslandSeed(position, type) {
    var typeSeed = 0;

    if (type === "tropical") typeSeed = 101;
    if (type === "rocky") typeSeed = 202;
    if (type === "mountain") typeSeed = 303;
    if (type === "mesa") typeSeed = 404;
    if (type === "spire") typeSeed = 505;
    if (type === "lowland") typeSeed = 606;

    return (
        (Math.floor(position[0] * 100) * 73856093) ^
        (Math.floor(position[2] * 100) * 19349663) ^
        (typeSeed * 83492791)
    ) >>> 0;
}

function randomRange(random, min, max) {
    return min + random() * (max - min);
}

function getTriangleNormal(a, b, c) {
    var ab = [
        b[0] - a[0],
        b[1] - a[1],
        b[2] - a[2]
    ];

    var ac = [
        c[0] - a[0],
        c[1] - a[1],
        c[2] - a[2]
    ];

    var normal = [
        ab[1] * ac[2] - ab[2] * ac[1],
        ab[2] * ac[0] - ab[0] * ac[2],
        ab[0] * ac[1] - ab[1] * ac[0]
    ];

    var length = Math.sqrt(
        normal[0] * normal[0] +
        normal[1] * normal[1] +
        normal[2] * normal[2]
    );

    if (length > 0) {
        normal[0] /= length;
        normal[1] /= length;
        normal[2] /= length;
    }

    return normal;
}


function createIsland(gl, config) {
    var newIsland = {
        position: config.position,
        radius: config.radius,
        height: config.height,
        type: config.type,

        positionBuffer: null,
        normalBuffer: null,
        texCoordBuffer: null,
        colorBuffer: null,

        vertexCount: 0
    };

    var vertices = [];
    var normals = [];
    var texCoords = [];
    var colors = [];

    var shape = getIslandShape(newIsland.type);

    var segments = shape.segments;
    var rings = shape.rings;
    var ringColors = shape.colors;

    // Cada ilha terá uma sequência aleatória própria.
    var seed = getIslandSeed(
        newIsland.position,
        newIsland.type
    );

    var random = createRandomGenerator(seed);

    // Randomização geral do perfil.
    // Configuração individual de cada tipo de ilha.
    var radiusScale;
    var heightScale;

    var peakCount;
    var peakStrengthMin;
    var peakStrengthMax;
    var peakWidthMin;
    var peakWidthMax;

    if (newIsland.type === "tropical") {
        radiusScale = randomRange(random, 0.95, 1.15);
        heightScale = randomRange(random, 0.85, 1.10);

        peakCount = Math.floor(randomRange(random, 2, 4));
        peakStrengthMin = 0.10;
        peakStrengthMax = 0.35;
        peakWidthMin = 0.40;
        peakWidthMax = 0.75;

    } else if (newIsland.type === "rocky") {
        radiusScale = randomRange(random, 0.85, 1.15);
        heightScale = randomRange(random, 0.85, 1.20);

        peakCount = Math.floor(randomRange(random, 4, 8));
        peakStrengthMin = 0.8;
        peakStrengthMax = 2.5;
        peakWidthMin = 0.12;
        peakWidthMax = 0.38;

    } else if (newIsland.type === "mountain") {
        radiusScale = randomRange(random, 0.85, 1.10);
        heightScale = randomRange(random, 0.90, 1.25);

        peakCount = Math.floor(randomRange(random, 2, 5));
        peakStrengthMin = 2.0;
        peakStrengthMax = 5.0;
        peakWidthMin = 0.20;
        peakWidthMax = 0.50;

    } else if (newIsland.type === "mesa") {
        radiusScale = randomRange(random, 0.90, 1.12);
        heightScale = randomRange(random, 0.90, 1.10);

        peakCount = Math.floor(randomRange(random, 2, 5));
        peakStrengthMin = 0.15;
        peakStrengthMax = 0.55;
        peakWidthMin = 0.35;
        peakWidthMax = 0.65;

    } else if (newIsland.type === "spire") {
        radiusScale = randomRange(random, 0.85, 1.10);
        heightScale = randomRange(random, 0.90, 1.25);

        peakCount = Math.floor(randomRange(random, 1, 3));
        peakStrengthMin = 5.0;
        peakStrengthMax = 9.0;
        peakWidthMin = 0.08;
        peakWidthMax = 0.22;

    } else if (newIsland.type === "lowland") {
        radiusScale = randomRange(random, 0.95, 1.15);
        heightScale = randomRange(random, 0.70, 0.95);

        peakCount = Math.floor(randomRange(random, 1, 4));
        peakStrengthMin = 0.05;
        peakStrengthMax = 0.20;
        peakWidthMin = 0.45;
        peakWidthMax = 0.80;
    }

    // Fases aleatórias para evitar formatos repetidos.
    var phase1 = randomRange(random, 0, Math.PI * 2);
    var phase2 = randomRange(random, 0, Math.PI * 2);
    var phase3 = randomRange(random, 0, Math.PI * 2);

    // Cria os picos em posições angulares aleatórias.
    var peaks = [];

    for (var p = 0; p < peakCount; p++) {
        peaks.push({
            angle: randomRange(random, 0, Math.PI * 2),
            width: randomRange(random, peakWidthMin, peakWidthMax),
            strength: randomRange(random, peakStrengthMin, peakStrengthMax)
        });
    }

    // Ruído angular compartilhado entre os anéis.
    var angleNoise = [];

    for (var i = 0; i < segments; i++) {
        angleNoise.push(randomRange(random, -1, 1));
    }

    var positions = [];

    // Gera os anéis com irregularidades individuais.
    rings.forEach(function(ring, ringIndex) {
        var currentRing = [];

        var ringRadiusScale = randomRange(random, 0.94, 1.06);
        var ringHeightScale = randomRange(random, 0.94, 1.06);

        var ringProgress = ringIndex / (rings.length - 1);

        for (var i = 0; i < segments; i++) {
            var angle = (i / segments) * Math.PI * 2;

            // Irregularidade natural do contorno.
            var variation =
                1 +
                Math.sin(angle * 3 + phase1) * ring.variation +
                Math.cos(angle * 5 + phase2) * ring.variation * 0.5 +
                Math.sin(angle * 7 + phase3) * ring.variation * 0.25 +
                angleNoise[i] * ring.variation * 0.35;

            // Influência dos picos naquela direção.
            var peakHeight = 0;
            var peakRadius = 0;

            for (var p = 0; p < peaks.length; p++) {
                var peak = peaks[p];

                var difference = Math.abs(angle - peak.angle);
                difference = Math.min(
                    difference,
                    Math.PI * 2 - difference
                );

                var influence = Math.exp(
                    -(difference * difference) /
                    (2 * peak.width * peak.width)
                );

                peakHeight += peak.strength * influence;
                peakRadius += influence * peak.strength * 0.025;
            }

            // A influência cresce conforme subimos na ilha.
            var radius = ring.radius *
                newIsland.radius *
                radiusScale *
                ringRadiusScale *
                (variation + peakRadius * ringProgress);

            var x = Math.cos(angle) * radius;
            var z = Math.sin(angle) * radius;

            var y = (
                ring.height * ringHeightScale +
                peakHeight * ringProgress
            ) * newIsland.height * heightScale / 9;

            currentRing.push([x, y, z]);
        }

        positions.push(currentRing);
    });

    function getIslandSurfacePoint(angle, radial) {

        var segmentFloat = (angle / (Math.PI * 2)) * segments;

        var i0 = Math.floor(segmentFloat) % segments;
        var i1 = (i0 + 1) % segments;

        var angleT = segmentFloat - Math.floor(segmentFloat);

        // Descobre qual anel possui o maior raio médio.
        var outerRingIndex = 0;
        var maxRadius = 0;

        for (var r = 0; r < positions.length; r++) {

            var averageRadius = 0;

            for (var i = 0; i < positions[r].length; i++) {

                var p = positions[r][i];

                averageRadius += Math.sqrt(
                    p[0] * p[0] + p[2] * p[2]
                );
            }

            averageRadius /= positions[r].length;

            if (averageRadius > maxRadius) {
                maxRadius = averageRadius;
                outerRingIndex = r;
            }
        }

        function interpolateRing(ringIndex) {

            var a = positions[ringIndex][i0];
            var b = positions[ringIndex][i1];

            return [
                a[0] + (b[0] - a[0]) * angleT,
                a[1] + (b[1] - a[1]) * angleT,
                a[2] + (b[2] - a[2]) * angleT
            ];
        }

        // Do anel externo até o último anel.
        var ringProgress = Math.min(radial / 0.8, 1);

        var ringFloat = outerRingIndex +
            (positions.length - 1 - outerRingIndex) * ringProgress;

        var r0 = Math.floor(ringFloat);
        var r1 = Math.min(r0 + 1, positions.length - 1);

        var ringT = ringFloat - r0;

        var p0 = interpolateRing(r0);
        var p1 = interpolateRing(r1);

        var surfacePoint = [
            p0[0] + (p1[0] - p0[0]) * ringT,
            p0[1] + (p1[1] - p0[1]) * ringT,
            p0[2] + (p1[2] - p0[2]) * ringT
        ];

        // Centro do topo.
        var topRing = positions[positions.length - 1];

        var centerY = 0;

        for (var i = 0; i < topRing.length; i++) {
            centerY += topRing[i][1];
        }

        centerY /= topRing.length;

        // Transição do último anel até o centro.
        if (radial > 0.8) {

            var centerProgress = (radial - 0.8) / 0.2;

            surfacePoint = [
                surfacePoint[0] * (1 - centerProgress),
                surfacePoint[1] * (1 - centerProgress) +
                    centerY * centerProgress,
                surfacePoint[2] * (1 - centerProgress)
            ];
        }

        return surfacePoint;
    }

    function addPropTriangle(a, b, c, color) {

        var uvA = [0, 0];
        var uvB = [0, 0];
        var uvC = [0, 0];

        addTriangle(
            a, b, c,
            color,
            uvA, uvB, uvC
        );
    }

    function addPalmTree(base, scale, random) {

        var trunkHeight = scale * (1.5 + random() * 0.7);
        var trunkRadius = scale * 0.09;

        var trunkTop = [
            base[0] + (random() - 0.5) * scale * 0.25,
            base[1] + trunkHeight,
            base[2] + (random() - 0.5) * scale * 0.25
        ];

        var trunkBottom = base;

        var sides = 6;

        // Tronco
        for (var i = 0; i < sides; i++) {

            var a1 = (i / sides) * Math.PI * 2;
            var a2 = ((i + 1) / sides) * Math.PI * 2;

            var p1 = [
                trunkBottom[0] + Math.cos(a1) * trunkRadius,
                trunkBottom[1],
                trunkBottom[2] + Math.sin(a1) * trunkRadius
            ];

            var p2 = [
                trunkBottom[0] + Math.cos(a2) * trunkRadius,
                trunkBottom[1],
                trunkBottom[2] + Math.sin(a2) * trunkRadius
            ];

            var p3 = [
                trunkTop[0] + Math.cos(a2) * trunkRadius * 0.55,
                trunkTop[1],
                trunkTop[2] + Math.sin(a2) * trunkRadius * 0.55
            ];

            var p4 = [
                trunkTop[0] + Math.cos(a1) * trunkRadius * 0.55,
                trunkTop[1],
                trunkTop[2] + Math.sin(a1) * trunkRadius * 0.55
            ];

            addPropTriangle(p1, p3, p2, [0.38, 0.22, 0.10]);
            addPropTriangle(p1, p4, p3, [0.45, 0.27, 0.12]);
        }

        // Folhas
        var leafCount = 7;

        for (var i = 0; i < leafCount; i++) {

            var angle = (i / leafCount) * Math.PI * 2;

            var length = scale * (0.9 + random() * 0.4);
            var droop = scale * (0.25 + random() * 0.25);

            var directionX = Math.cos(angle);
            var directionZ = Math.sin(angle);

            var tip = [
                trunkTop[0] + directionX * length,
                trunkTop[1] - droop,
                trunkTop[2] + directionZ * length
            ];

            var middle = [
                trunkTop[0] + directionX * length * 0.5,
                trunkTop[1] + scale * 0.12,
                trunkTop[2] + directionZ * length * 0.5
            ];

            var sideX = -directionZ * scale * 0.12;
            var sideZ = directionX * scale * 0.12;

            var left = [
                middle[0] + sideX,
                middle[1],
                middle[2] + sideZ
            ];

            var right = [
                middle[0] - sideX,
                middle[1],
                middle[2] - sideZ
            ];

            var green = [
                0.08 + random() * 0.08,
                0.35 + random() * 0.20,
                0.08
            ];

            // Face frontal e verso para as folhas serem visíveis dos dois lados
            addPropTriangle(trunkTop, left, tip, green);
            addPropTriangle(trunkTop, tip, left, green);

            addPropTriangle(trunkTop, tip, right, green);
            addPropTriangle(trunkTop, right, tip, green);
        }
    }

    function addBush(base, scale, random) {

        // Cada arbusto terá vários pequenos volumes.
        var blobCount = 3 + Math.floor(random() * 3);

        for (var b = 0; b < blobCount; b++) {

            var angle = random() * Math.PI * 2;
            var offset = scale * random() * 0.30;

            var center = [
                base[0] + Math.cos(angle) * offset,
                base[1],
                base[2] + Math.sin(angle) * offset
            ];

            var radius = scale * (0.25 + random() * 0.15);
            var height = scale * (0.45 + random() * 0.25);

            var top = [
                center[0] + (random() - 0.5) * radius * 0.3,
                center[1] + height,
                center[2] + (random() - 0.5) * radius * 0.3
            ];

            var bottom = [
                center[0],
                center[1] + 0.05,
                center[2]
            ];

            var sides = 6;
            var ring = [];

            for (var i = 0; i < sides; i++) {

                var a = (i / sides) * Math.PI * 2;

                ring.push([
                    center[0] + Math.cos(a) * radius,
                    center[1] + height * (0.30 + random() * 0.12),
                    center[2] + Math.sin(a) * radius
                ]);
            }

            // Variação de tonalidade entre os volumes.
            var shade = random() * 0.12;

            var green = [
                0.10 + shade,
                0.34 + random() * 0.18,
                0.06 + shade * 0.4
            ];

            // Garante que as faces estejam orientadas para fora.
            function addBushFace(a, b, c) {

                var ab = [
                    b[0] - a[0],
                    b[1] - a[1],
                    b[2] - a[2]
                ];

                var ac = [
                    c[0] - a[0],
                    c[1] - a[1],
                    c[2] - a[2]
                ];

                var normal = [
                    ab[1] * ac[2] - ab[2] * ac[1],
                    ab[2] * ac[0] - ab[0] * ac[2],
                    ab[0] * ac[1] - ab[1] * ac[0]
                ];

                var faceCenter = [
                    (a[0] + b[0] + c[0]) / 3,
                    (a[1] + b[1] + c[1]) / 3,
                    (a[2] + b[2] + c[2]) / 3
                ];

                var outward = [
                    faceCenter[0] - center[0],
                    faceCenter[1] - (center[1] + height * 0.35),
                    faceCenter[2] - center[2]
                ];

                var dot =
                    normal[0] * outward[0] +
                    normal[1] * outward[1] +
                    normal[2] * outward[2];

                if (dot < 0) {
                    addPropTriangle(a, c, b, green);
                } else {
                    addPropTriangle(a, b, c, green);
                }
            }

            // Faces superiores e inferiores.
            for (var i = 0; i < sides; i++) {

                var next = (i + 1) % sides;

                addBushFace(top, ring[i], ring[next]);
                addBushFace(bottom, ring[next], ring[i]);
            }
        }
    }

    function addRock(base, scale, random) {

        var sides = 6;

        var bottom = [
            base[0],
            base[1],
            base[2]
        ];

        var top = [
            base[0] + (random() - 0.5) * scale * 0.2,
            base[1] + scale * (0.6 + random() * 0.4),
            base[2] + (random() - 0.5) * scale * 0.2
        ];

        var ring = [];

        for (var i = 0; i < sides; i++) {

            var angle = (i / sides) * Math.PI * 2;

            var radius = scale * (0.65 + random() * 0.35);

            ring.push([
                base[0] + Math.cos(angle) * radius,
                base[1] + scale * (0.15 + random() * 0.2),
                base[2] + Math.sin(angle) * radius
            ]);
        }

        for (var i = 0; i < sides; i++) {

            var next = (i + 1) % sides;

            var colorVariation = random() * 0.12;

            var rockColor = [
                0.35 + colorVariation,
                0.32 + colorVariation,
                0.27 + colorVariation
            ];

            // Parte superior
            addPropTriangle(
                ring[i],
                top,
                ring[next],
                rockColor
            );

            // Parte inferior
            addPropTriangle(
                bottom,
                ring[next],
                ring[i],
                [
                    rockColor[0] * 0.75,
                    rockColor[1] * 0.75,
                    rockColor[2] * 0.75
                ]
            );
        }
    }

    // Adiciona um triângulo com sua normal calculada.
    function addTriangle(a, b, c, color, uvA, uvB, uvC) {
        vertices.push(
            ...a,
            ...b,
            ...c
        );

        var normal = getTriangleNormal(a, b, c);

        for (var j = 0; j < 3; j++) {
            normals.push(
                normal[0],
                normal[1],
                normal[2]
            );

            colors.push(
                color[0],
                color[1],
                color[2]
            );
        }

        texCoords.push(
            ...uvA,
            ...uvB,
            ...uvC
        );
    }

    // Conecta os anéis.
    for (var r = 0; r < rings.length - 1; r++) {
        for (var i = 0; i < segments; i++) {
            var next = (i + 1) % segments;

            var a = positions[r][i];
            var b = positions[r][next];
            var c = positions[r + 1][i];
            var d = positions[r + 1][next];

            var color = ringColors[r];

            var u1 = i / segments;
            var u2 = next / segments;

            var v1 = r / (rings.length - 1);
            var v2 = (r + 1) / (rings.length - 1);

            addTriangle(
                a, c, b,
                color,
                [u1, v1],
                [u1, v2],
                [u2, v1]
            );

            addTriangle(
                b, c, d,
                color,
                [u2, v1],
                [u1, v2],
                [u2, v2]
            );
        }
    }

    // Fecha o topo usando a média da altura dos vértices superiores.
    var topRing = positions[positions.length - 1];

    var topY = 0;

    for (var i = 0; i < topRing.length; i++) {
        topY += topRing[i][1];
    }

    topY /= topRing.length;

    var topCenter = [0, topY, 0];
    var topColor = ringColors[ringColors.length - 1];

    for (var i = 0; i < segments; i++) {
        var next = (i + 1) % segments;

        var a = topRing[i];
        var b = topRing[next];

        addTriangle(
            a,
            topCenter,
            b,
            topColor,
            [i / segments, 0],
            [(i + 0.5) / segments, 1],
            [next / segments, 0]
        );
    }


    if (newIsland.type === "tropical") {
        //Palmeiras
        var palmCount = 5 + Math.floor(random() * 7);

        for (var i = 0; i < palmCount; i++) {

            var angle = random() * Math.PI * 2;
            var radial = 0.15 + random() * 0.75;

            var point = getIslandSurfacePoint(angle, radial);

            // Evita colocar palmeiras debaixo d'água
            if (point[1] < 1.0) {
                continue;
            }

            var palmScale = 10 + random() * 4;

            addPalmTree(point, palmScale, random);
        }

        // Arbustos
        var bushCount = 12 + Math.floor(random() * 10);

        for (var i = 0; i < bushCount; i++) {

            var angle = random() * Math.PI * 2;
            var radial = 0.18 + random() * 0.68;

            var point = getIslandSurfacePoint(angle, radial);

            if (point[1] < 1.0) {
                continue;
            }

            var bushScale = 5 + random() * 5;

            addBush(point, bushScale, random);
        }

        // Pedras
        var rockCount = 10 + Math.floor(random() * 12);

        for (var i = 0; i < rockCount; i++) {

            var angle = random() * Math.PI * 2;
            var radial = 0.65 + random() * 0.25;

            var point = getIslandSurfacePoint(angle, radial);

            if (point[1] < 0.5) {
                continue;
            }

            var rockScale = 0.7 + random() * 4.8;

            addRock(point, rockScale, random);
        }
    }


    newIsland.vertexCount = vertices.length / 3;

    // Cria os buffers.
    newIsland.positionBuffer = gl.createBuffer();
    newIsland.normalBuffer = gl.createBuffer();
    newIsland.texCoordBuffer = gl.createBuffer();
    newIsland.colorBuffer = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, newIsland.positionBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, newIsland.normalBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(normals),
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, newIsland.texCoordBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(texCoords),
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, newIsland.colorBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(colors),
        gl.STATIC_DRAW
    );

    console.log(
        "Ilha criada:",
        newIsland.type,
        newIsland.vertexCount,
        "vértices"
    );

    return newIsland;
}

function drawIsland(gl, viewProjection, island) {
    var translationMatrix = math.matrix([
        [1, 0, 0, island.position[0]],
        [0, 1, 0, island.position[1]],
        [0, 0, 1, island.position[2]],
        [0, 0, 0, 1]
    ]);

    var transformProjection = math.multiply(
        viewProjection,
        translationMatrix
    );

    gl.uniformMatrix4fv(
        gl.getUniformLocation(prog, "transfproj"),
        false,
        math.flatten(math.transpose(transformProjection))._data
    );

    gl.uniformMatrix4fv(
        gl.getUniformLocation(prog, "transf"),
        false,
        math.flatten(math.transpose(translationMatrix))._data
    );

    // Posições.
    var positionLocation = gl.getAttribLocation(prog, "position");

    gl.bindBuffer(gl.ARRAY_BUFFER, island.positionBuffer);
    gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(positionLocation);

    // Normais.
    var normalLocation = gl.getAttribLocation(prog, "normal");

    gl.bindBuffer(gl.ARRAY_BUFFER, island.normalBuffer);
    gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(normalLocation);

    // Coordenadas de textura.
    var texCoordLocation = gl.getAttribLocation(prog, "texCoord");

    gl.bindBuffer(gl.ARRAY_BUFFER, island.texCoordBuffer);
    gl.vertexAttribPointer(texCoordLocation, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(texCoordLocation);

    // Não utiliza o efeito de espuma.
    var foamLocation = gl.getAttribLocation(prog, "foamHeight");

    if (foamLocation >= 0) {
        gl.disableVertexAttribArray(foamLocation);
        gl.vertexAttrib1f(foamLocation, 0.0);
    }

    var useFoamLocation = gl.getUniformLocation(prog, "useFoam");
    gl.uniform1f(useFoamLocation, 0.0);

    var solidColorLocation = gl.getUniformLocation(prog, "solidColor");
    var useSolidColorLocation = gl.getUniformLocation(prog, "useSolidColor");

    var useVertexColorLocation =
    gl.getUniformLocation(prog, "useVertexColor");

    gl.uniform1f(useVertexColorLocation, 1.0);
    gl.uniform1f(useSolidColorLocation, 0.0);

    // Cores por vértice
    var colorLocation = gl.getAttribLocation(prog, "color");

    gl.bindBuffer(gl.ARRAY_BUFFER, island.colorBuffer);
    gl.vertexAttribPointer(
        colorLocation,
        3,
        gl.FLOAT,
        false,
        0,
        0
    );
    gl.enableVertexAttribArray(colorLocation);

    gl.drawArrays(gl.TRIANGLES, 0, island.vertexCount);

    gl.uniform1f(useSolidColorLocation, 0.0);

    gl.uniform1f(useVertexColorLocation, 0.0);

    // Evita que o atributo de cor interfira no desenho do navio.
    gl.disableVertexAttribArray(colorLocation);
    gl.vertexAttrib3f(colorLocation, 1.0, 1.0, 1.0);
}


function resolveIslandCollision(ship, boatRadius) {

    for (var i = 0; i < islands.length; i++) {

        var island = islands[i];

        var dx = ship.position[0] - island.position[0];
        var dz = ship.position[2] - island.position[2];

        var distance = Math.sqrt(dx * dx + dz * dz);

        // Raio aproximado da área ocupada pela ilha.
        var collisionRadius = island.radius * 1.15 + boatRadius;

        if (distance < collisionRadius) {

            // Direção do centro da ilha até o barco.
            var nx;
            var nz;

            if (distance > 0.0001) {
                nx = dx / distance;
                nz = dz / distance;
            } else {
                nx = 1;
                nz = 0;
            }

            // Reposiciona o barco para fora da ilha.
            ship.position[0] =
                island.position[0] + nx * collisionRadius;

            ship.position[2] =
                island.position[2] + nz * collisionRadius;

            return true;
        }
    }

    return false;
}
