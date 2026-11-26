
var island = {
    position: [0, 0, -120],
    radius: 25,
    height: 12,

    positionBuffer: null,
    normalBuffer: null,
    texCoordBuffer: null,
    colorBuffer: null,

    vertexCount: 0
};


function createIsland(gl) {
    var vertices = [];
    var normals = [];
    var texCoords = [];
    var colors = [];

    var segments = 32;

    // Anéis da ilha:
    // raio, altura e irregularidade.
    var rings = [
        { radius: 1.00, height: 0.0, variation: 0.08 },
        { radius: 0.85, height: 0.5, variation: 0.07 },
        { radius: 0.65, height: 3.0, variation: 0.05 },
        { radius: 0.35, height: 7.0, variation: 0.03 },
        { radius: 0.10, height: 9.0, variation: 0.02 }
    ];

    var ringColors = [
        [0.85, 0.68, 0.38], // Areia
        [0.85, 0.68, 0.38], // Areia
        [0.42, 0.40, 0.36], // Rocha
        [0.22, 0.48, 0.18]  // Vegetação
    ];

    var positions = [];

    // Gera os vértices dos anéis.
    rings.forEach(function(ring, ringIndex) {
        var currentRing = [];

        for (var i = 0; i < segments; i++) {
            var angle = (i / segments) * Math.PI * 2;

            var variation =
                1 +
                Math.sin(angle * 3 + 1.2) * ring.variation +
                Math.cos(angle * 5) * ring.variation * 0.5;

            var radius = ring.radius * island.radius * variation;

            var x = Math.cos(angle) * radius;
            var z = Math.sin(angle) * radius;

            var y = ring.height * island.height / 9;

            currentRing.push([x, y, z]);
        }

        positions.push(currentRing);
    });

    // Conecta os anéis formando triângulos.
    for (var r = 0; r < rings.length - 1; r++) {
        for (var i = 0; i < segments; i++) {
            var next = (i + 1) % segments;

            var a = positions[r][i];
            var b = positions[r][next];
            var c = positions[r + 1][i];
            var d = positions[r + 1][next];

            var color = ringColors[r];

            for (var j = 0; j < 6; j++) {
                colors.push(
                    color[0],
                    color[1],
                    color[2]
                );
            }

            vertices.push(
                ...a, ...c, ...b,
                ...b, ...c, ...d
            );

            for (var j = 0; j < 6; j++) {
                normals.push(0, 1, 0);
            }

            texCoords.push(
                i / segments, r / (rings.length - 1),
                i / segments, (r + 1) / (rings.length - 1),
                next / segments, r / (rings.length - 1),

                next / segments, r / (rings.length - 1),
                i / segments, (r + 1) / (rings.length - 1),
                next / segments, (r + 1) / (rings.length - 1)
            );
        }
    }

    island.vertexCount = vertices.length / 3;

    island.positionBuffer = gl.createBuffer();
    island.normalBuffer = gl.createBuffer();
    island.texCoordBuffer = gl.createBuffer();
    island.colorBuffer = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, island.positionBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, island.normalBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(normals),
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, island.texCoordBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(texCoords),
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, island.colorBuffer);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(colors),
        gl.STATIC_DRAW
    );

    console.log("Ilha criada:", island.vertexCount, "vértices");
}

function drawIsland(gl, viewProjection) {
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
    gl.uniform1f(
        gl.getUniformLocation(prog, "useSolidColor"),
        0.0
    );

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

    // Verde para testar a ilha.
    gl.uniform3f(
        solidColorLocation,
        0.25,
        0.55,
        0.20
    );

    gl.uniform1f(useSolidColorLocation, 1.0);

    gl.drawArrays(gl.TRIANGLES, 0, island.vertexCount);

    gl.uniform1f(useSolidColorLocation, 0.0);

    gl.uniform1f(useVertexColorLocation, 0.0);

    // Evita que o atributo de cor interfira no desenho do navio.
    gl.disableVertexAttribArray(colorLocation);
    gl.vertexAttrib3f(colorLocation, 1.0, 1.0, 1.0);
}