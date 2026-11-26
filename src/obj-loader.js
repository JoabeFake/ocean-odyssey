// src/obj-loader.js

// Converte um índice do OBJ para um índice de array JavaScript.
// No OBJ, os índices começam em 1.
// Índices negativos contam a partir do último elemento.
function objIndex(index, arrayLength) {
    var i = parseInt(index, 10);

    if (i < 0) {
        return arrayLength + i;
    }

    return i - 1;
}

// Calcula a normal de um triângulo.
function calculateFaceNormal(a, b, c) {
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

    var length = Math.hypot(
        normal[0],
        normal[1],
        normal[2]
    );

    if (length === 0) {
        return [0, 1, 0];
    }

    return [
        normal[0] / length,
        normal[1] / length,
        normal[2] / length
    ];
}

// Interpreta o conteúdo textual de um arquivo OBJ.
function parseOBJ(text) {
    var positions = [];
    var texCoords = [];
    var normals = [];

    // Dados finais, já organizados para o WebGL.
    var outPositions = [];
    var outTexCoords = [];
    var outNormals = [];

    var lines = text.split("\n");

    for (var lineNumber = 0; lineNumber < lines.length; lineNumber++) {
        var line = lines[lineNumber].trim();

        // Ignora linhas vazias e comentários.
        if (line === "" || line.startsWith("#")) {
            continue;
        }

        var parts = line.split(/\s+/);
        var type = parts[0];

        // Posição: v x y z [r g b]
        if (type === "v") {
            positions.push([
                parseFloat(parts[1]),
                parseFloat(parts[2]),
                parseFloat(parts[3])
            ]);
        }

        // Coordenada de textura: vt u v
        else if (type === "vt") {
            texCoords.push([
                parseFloat(parts[1]),
                parseFloat(parts[2])
            ]);
        }

        // Normal: vn x y z
        else if (type === "vn") {
            normals.push([
                parseFloat(parts[1]),
                parseFloat(parts[2]),
                parseFloat(parts[3])
            ]);
        }

        // Face: f v/vt/vn v/vt/vn ...
        else if (type === "f") {
            var face = [];

            for (var j = 1; j < parts.length; j++) {
                var indices = parts[j].split("/");

                var positionIndex = objIndex(
                    indices[0],
                    positions.length
                );

                var texCoordIndex = indices[1]
                    ? objIndex(indices[1], texCoords.length)
                    : -1;

                var normalIndex = indices[2]
                    ? objIndex(indices[2], normals.length)
                    : -1;

                if (
                    positionIndex < 0 ||
                    positionIndex >= positions.length
                ) {
                    throw new Error(
                        "Índice de posição inválido na linha " +
                        (lineNumber + 1)
                    );
                }

                face.push({
                    position: positions[positionIndex],
                    texCoord: texCoordIndex >= 0
                        ? texCoords[texCoordIndex]
                        : [0, 0],
                    normal: normalIndex >= 0
                        ? normals[normalIndex]
                        : null
                });
            }

            // Transforma polígonos em triângulos.
            // Exemplo: um quadrilátero vira dois triângulos.
            for (var k = 1; k < face.length - 1; k++) {
                var triangle = [
                    face[0],
                    face[k],
                    face[k + 1]
                ];

                var faceNormal = calculateFaceNormal(
                    triangle[0].position,
                    triangle[1].position,
                    triangle[2].position
                );

                for (var t = 0; t < 3; t++) {
                    var vertex = triangle[t];

                    outPositions.push(
                        vertex.position[0],
                        vertex.position[1],
                        vertex.position[2]
                    );

                    outTexCoords.push(
                        vertex.texCoord[0],
                        vertex.texCoord[1]
                    );

                    var n = vertex.normal || faceNormal;

                    outNormals.push(n[0], n[1], n[2]);
                }
            }
        }
    }

    if (outPositions.length === 0) {
        throw new Error("O arquivo OBJ não contém faces válidas.");
    }

    return {
        positions: new Float32Array(outPositions),
        texCoords: new Float32Array(outTexCoords),
        normals: new Float32Array(outNormals),
        vertexCount: outPositions.length / 3
    };
}

// Cria um buffer WebGL a partir de um array.
function createOBJBuffer(gl, data) {
    var buffer = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        data,
        gl.STATIC_DRAW
    );

    return buffer;
}

// Carrega o OBJ e cria os buffers.
async function loadOBJ(gl, url) {
    var response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            "Não foi possível carregar o OBJ: " + url
        );
    }

    var objText = await response.text();
    var mesh = parseOBJ(objText);

    mesh.positionBuffer = createOBJBuffer(
        gl,
        mesh.positions
    );

    mesh.texCoordBuffer = createOBJBuffer(
        gl,
        mesh.texCoords
    );

    mesh.normalBuffer = createOBJBuffer(
        gl,
        mesh.normals
    );

    console.log(
        "Modelo OBJ carregado:",
        mesh.vertexCount,
        "vértices"
    );

    return mesh;
}