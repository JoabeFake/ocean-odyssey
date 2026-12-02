var ocean = {
    chunkSize: 512,
    chunkRadius: 1,
    divisions: 64,
    
    amplitude: 0.15,
    frequency: 0.12,
    speed: 1.5,

    chunks: [],

    centerChunkX: null,
    centerChunkZ: null,

    lod: {
        levels: [
            {divisions: 64, distance: 128},
            {divisions: 32, distance: 256},
            {divisions: 16, distance: Infinity},
        ]
    }
};

function createOceanChunk(gl, chunkX, chunkZ, divisions) {
    var vertices = [];
    var texCoords = [];
    var normals = [];
    var indices = [];
    var foamHeights = [];

    if(divisions === undefined){
        divisions = ocean.divisions;
    }

    var size = ocean.chunkSize;
    var step = size / divisions;

    var originX = chunkX * size;
    var originZ = chunkZ * size;

    for (var z = 0; z <= divisions; z++) {
        for (var x = 0; x <= divisions; x++) {
            var px = originX + x * step;
            var pz = originZ + z * step;

            vertices.push(px, -0.5, pz);

            texCoords.push(
                px / 25,
                pz / 25
            );

            normals.push(0, 1, 0);
            foamHeights.push(0);
        }
    }

    for (var z = 0; z < divisions; z++) {
        for (var x = 0; x < divisions; x++) {
            var i = z * (divisions + 1) + x;

            indices.push(
                i,
                i + divisions + 1,
                i + 1,

                i + 1,
                i + divisions + 1,
                i + divisions + 2
            );
        }
    }

    var chunk = {
        x: chunkX,
        z: chunkZ,
        divisions: divisions,

        positionBuffer: gl.createBuffer(),
        normalBuffer: gl.createBuffer(),
        texCoordBuffer: gl.createBuffer(),
        foamBuffer: gl.createBuffer(),
        indexBuffer: gl.createBuffer(),

        positions: new Float32Array(vertices),
        normals: new Float32Array(normals),
        foamHeights: new Float32Array(foamHeights),
        texCoords: new Float32Array(texCoords),

        indexCount: indices.length
    };

    gl.bindBuffer(gl.ARRAY_BUFFER, chunk.positionBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        chunk.positions,
        gl.DYNAMIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, chunk.normalBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        chunk.normals,
        gl.DYNAMIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, chunk.texCoordBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        chunk.texCoords,
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, chunk.foamBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        chunk.foamHeights,
        gl.DYNAMIC_DRAW
    );

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, chunk.indexBuffer);
    gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        new Uint16Array(indices),
        gl.STATIC_DRAW
    );

    return chunk;
}

function repositionOceanChunk(gl, chunk, chunkX, chunkZ) {
    var divisions = chunk.divisions;
    var size = ocean.chunkSize;
    var step = size / divisions;

    var originX = chunkX * size;
    var originZ = chunkZ * size;

    chunk.x = chunkX;
    chunk.z = chunkZ;

    for (var z = 0; z <= divisions; z++) {
        for (var x = 0; x <= divisions; x++) {
            var i = z * (divisions + 1) + x;

            var px = originX + x * step;
            var pz = originZ + z * step;

            // Atualiza as posições horizontais.
            chunk.positions[i * 3] = px;
            chunk.positions[i * 3 + 2] = pz;

            // Mantém a escala da textura.
            chunk.texCoords[i * 2] = px / 25;
            chunk.texCoords[i * 2 + 1] = pz / 25;
        }
    }

    // Atualiza os dados dos buffers existentes.
    gl.bindBuffer(gl.ARRAY_BUFFER, chunk.positionBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, chunk.positions);

    gl.bindBuffer(gl.ARRAY_BUFFER, chunk.texCoordBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, chunk.texCoords);
}


function updateOceanChunks(gl, shipPosition) {
    var centerX = Math.floor(
        shipPosition[0] / ocean.chunkSize
    );

    var centerZ = Math.floor(
        shipPosition[2] / ocean.chunkSize
    );

    if (
        centerX === ocean.centerChunkX &&
        centerZ === ocean.centerChunkZ
    ) {
        return;
    }

    ocean.centerChunkX = centerX;
    ocean.centerChunkZ = centerZ;

    var desired = [];

    for (
        var z = centerZ - ocean.chunkRadius;
        z <= centerZ + ocean.chunkRadius;
        z++
    ) {
        for (
            var x = centerX - ocean.chunkRadius;
            x <= centerX + ocean.chunkRadius;
            x++
        ) {
            desired.push({ x: x, z: z });
        }
    }

    var retained = [];
    var reusable = [];

    ocean.chunks.forEach(function(chunk) {
        var needed = desired.some(function(pos) {
            return pos.x === chunk.x && pos.z === chunk.z;
        });

        if (needed) {
            retained.push(chunk);
        } else {
            reusable.push(chunk);
        }
    });

    var reusedCount = 0;
    var createdCount = 0;

    desired.forEach(function(pos) {
        var alreadyExists = retained.some(function(chunk) {
            return chunk.x === pos.x && chunk.z === pos.z;
        });

        if (alreadyExists) {
            return;
        }

        var chunk;

        if (reusable.length > 0) {
            chunk = reusable.pop();

            repositionOceanChunk(
                gl,
                chunk,
                pos.x,
                pos.z
            );

            reusedCount++;
        } else {
            chunk = createOceanChunk(
                gl,
                pos.x,
                pos.z
            );

            createdCount++;
        }

        retained.push(chunk);
    });

    ocean.chunks = retained;

    console.log(
        "Oceano atualizado:",
        "Reutilizados:", reusedCount,
        "Criados:", createdCount,
        "Total:", ocean.chunks.length
    );
}

function getChunkLOD(chunk, shipPosition) {
    var minX = chunk.x * ocean.chunkSize;
    var maxX = minX + ocean.chunkSize;

    var minZ = chunk.z * ocean.chunkSize;
    var maxZ = minZ + ocean.chunkSize;

    var dx = Math.max(
        minX - shipPosition[0],
        0,
        shipPosition[0] - maxX
    );

    var dz = Math.max(
        minZ - shipPosition[2],
        0,
        shipPosition[2] - maxZ
    );

    var distance = Math.sqrt(dx * dx + dz * dz);

    for (var i = 0; i < ocean.lod.levels.length; i++) {
        var level = ocean.lod.levels[i];

        if (distance <= level.distance) {
            return {
                divisions: level.divisions,
                distance: distance
            };
        }
    }

    return ocean.lod.levels[ocean.lod.levels.length - 1];
}

function updateOceanLOD(gl, shipPosition) {
    ocean.chunks.forEach(function(chunk) {
        var lod = getChunkLOD(chunk, shipPosition);

        if (chunk.divisions === lod.divisions) {
            return;
        }

        console.log(
            "Alterando LOD do chunk:",
            chunk.x, chunk.z,
            chunk.divisions, "->", lod.divisions
        );

        // Cria uma nova geometria com a resolução desejada.
        var newChunk = createOceanChunk(
            gl,
            chunk.x,
            chunk.z,
            lod.divisions
        );

        // Remove os buffers antigos.
        gl.deleteBuffer(chunk.positionBuffer);
        gl.deleteBuffer(chunk.normalBuffer);
        gl.deleteBuffer(chunk.texCoordBuffer);
        gl.deleteBuffer(chunk.foamBuffer);
        gl.deleteBuffer(chunk.indexBuffer);

        // Substitui os dados do chunk.
        var index = ocean.chunks.indexOf(chunk);
        ocean.chunks[index] = newChunk;
    });
}

function createOcean(gl) {
    ocean.chunks = [];

    for (var z = -ocean.chunkRadius; z <= ocean.chunkRadius; z++) {
        for (var x = -ocean.chunkRadius; x <= ocean.chunkRadius; x++) {
            var chunk = createOceanChunk(gl, x, z);
            ocean.chunks.push(chunk);
        }
    }

    // Criar a textura azul do oceano
    ocean.texture = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_2D, ocean.texture);

    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([15, 95, 190, 235])
    );

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    console.log("Chunks criados:", ocean.chunks.length);
}

function getOceanWaveHeight(px, pz, time) {
    var t = time * ocean.speed;

    var wave1 =
        1.40 * Math.sin(
            px * 0.035 +
            pz * 0.012 +
            t * 0.9
        );

    var wave2 =
        0.85 * Math.sin(
            px * -0.018 +
            pz * 0.045 -
            t * 0.75
        );

    var wave3 =
        0.55 * Math.sin(
            px * 0.075 -
            pz * 0.052 +
            t * 1.35
        );

    var wave4 =
        0.35 * Math.sin(
            px * 0.012 +
            pz * 0.09 -
            t * 0.55
        );

    var wave5 =
        0.25 * Math.cos(
            px * 0.11 +
            pz * 0.025 +
            t * 1.7
        );

    return wave1 + wave2 + wave3 + wave4 + wave5;
}

function updateOcean(gl, time) {
    var t = time * ocean.speed;

    ocean.chunks.forEach(function(chunk) {
        var vertices = chunk.positions;
        var normals = chunk.normals;
        var foam = chunk.foamHeights;

        var divisions = chunk.divisions;
        var step = ocean.chunkSize / divisions;

        var originX = chunk.x * ocean.chunkSize;
        var originZ = chunk.z * ocean.chunkSize;

        for (var z = 0; z <= divisions; z++) {
            for (var x = 0; x <= divisions; x++) {
                var index = (z * (divisions + 1) + x) * 3;

                // Coordenadas globais
                var px = originX + x * step;
                var pz = originZ + z * step;

                // Onda 1: movimento principal
                var wave1 =
                    1.40 * Math.sin(
                        px * 0.035 +
                        pz * 0.012 +
                        t * 0.9
                    );

                // Onda 2: movimento diagonal contrário
                var wave2 =
                    0.85 * Math.sin(
                        px * -0.018 +
                        pz * 0.045 -
                        t * 0.75
                    );

                // Onda 3: ondas menores e mais rápidas
                var wave3 =
                    0.55 * Math.sin(
                        px * 0.075 -
                        pz * 0.052 +
                        t * 1.35
                    );

                // Onda 4: ondulações longas
                var wave4 =
                    0.35 * Math.sin(
                        px * 0.012 +
                        pz * 0.09 -
                        t * 0.55
                    );

                // Onda 5: detalhes mais curtos
                var wave5 =
                    0.25 * Math.cos(
                        px * 0.11 +
                        pz * 0.025 +
                        t * 1.7
                    );

                var wave = wave1 + wave2 + wave3 + wave4 + wave5;

                vertices[index + 1] = -0.5 + wave;
                foam[index / 3] = wave;

                // Derivada em X
                var dx =
                    1.40 * 0.035 * Math.cos(
                        px * 0.035 + pz * 0.012 + t * 0.9
                    )
                    -
                    0.85 * 0.018 * Math.cos(
                        px * -0.018 + pz * 0.045 - t * 0.75
                    )
                    +
                    0.55 * 0.075 * Math.cos(
                        px * 0.075 - pz * 0.052 + t * 1.35
                    )
                    +
                    0.35 * 0.012 * Math.cos(
                        px * 0.012 + pz * 0.09 - t * 0.55
                    )
                    -
                    0.25 * 0.11 * Math.sin(
                        px * 0.11 + pz * 0.025 + t * 1.7
                    );

                var dz =
                    1.40 * 0.012 * Math.cos(
                        px * 0.035 + pz * 0.012 + t * 0.9
                    )
                    +
                    0.85 * 0.045 * Math.cos(
                        px * -0.018 + pz * 0.045 - t * 0.75
                    )
                    -
                    0.55 * 0.052 * Math.cos(
                        px * 0.075 - pz * 0.052 + t * 1.35
                    )
                    +
                    0.35 * 0.09 * Math.cos(
                        px * 0.012 + pz * 0.09 - t * 0.55
                    )
                    -
                    0.25 * 0.025 * Math.sin(
                        px * 0.11 + pz * 0.025 + t * 1.7
                    );

                var length = Math.sqrt(dx * dx + 1 + dz * dz);

                normals[index] = -dx / length;
                normals[index + 1] = 1 / length;
                normals[index + 2] = -dz / length;
            }
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, chunk.positionBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);

        gl.bindBuffer(gl.ARRAY_BUFFER, chunk.normalBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, normals);

        gl.bindBuffer(gl.ARRAY_BUFFER, chunk.foamBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, foam);
    });
}

function drawOcean(gl) {
    var positionLocation = gl.getAttribLocation(prog, "position");
    var texCoordLocation = gl.getAttribLocation(prog, "texCoord");
    var normalLocation = gl.getAttribLocation(prog, "normal");
    var foamLocation = gl.getAttribLocation(prog, "foamHeight");

    // Textura do oceano
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, ocean.texture);

    var texLocation = gl.getUniformLocation(prog, "tex");
    gl.uniform1i(texLocation, 0);

    var useFoamLocation = gl.getUniformLocation(prog, "useFoam");
    gl.uniform1f(useFoamLocation, 1.0);

    // Desenha cada chunk
    ocean.chunks.forEach(function(chunk) {

        // Posições
        gl.bindBuffer(gl.ARRAY_BUFFER, chunk.positionBuffer);
        gl.vertexAttribPointer(
            positionLocation, 3, gl.FLOAT, false, 0, 0
        );
        gl.enableVertexAttribArray(positionLocation);

        // Coordenadas de textura
        gl.bindBuffer(gl.ARRAY_BUFFER, chunk.texCoordBuffer);
        gl.vertexAttribPointer(
            texCoordLocation, 2, gl.FLOAT, false, 0, 0
        );
        gl.enableVertexAttribArray(texCoordLocation);

        // Normais
        gl.bindBuffer(gl.ARRAY_BUFFER, chunk.normalBuffer);
        gl.vertexAttribPointer(
            normalLocation, 3, gl.FLOAT, false, 0, 0
        );
        gl.enableVertexAttribArray(normalLocation);

        // Espuma
        gl.bindBuffer(gl.ARRAY_BUFFER, chunk.foamBuffer);
        gl.vertexAttribPointer(
            foamLocation, 1, gl.FLOAT, false, 0, 0
        );
        gl.enableVertexAttribArray(foamLocation);

        // Índices
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, chunk.indexBuffer);

        gl.drawElements(
            gl.TRIANGLES,
            chunk.indexCount,
            gl.UNSIGNED_SHORT,
            0
        );
    });
}