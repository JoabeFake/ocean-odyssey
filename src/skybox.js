
var skybox = {
    program: null,
    buffer: null,
    texture: null,
    ready: false
};


function setupSkybox() {
    var vertexSource = document.getElementById(
        "skybox-vertex-shader"
    ).text;

    var fragmentSource = document.getElementById(
        "skybox-fragment-shader"
    ).text;

    var vertexShader = createShader(
        gl, gl.VERTEX_SHADER, vertexSource
    );

    var fragmentShader = createShader(
        gl, gl.FRAGMENT_SHADER, fragmentSource
    );

    skybox.program = createProgram(
        gl, vertexShader, fragmentShader
    );

    // Geometria do cubo
    var vertices = new Float32Array([
        // Frente
        -1,-1,1,  1,-1,1,  1,1,1,
        -1,-1,1,  1,1,1,  -1,1,1,

        // Trás
        1,-1,-1,  -1,-1,-1,  -1,1,-1,
        1,-1,-1,  -1,1,-1,  1,1,-1,

        // Direita
        1,-1,1,  1,-1,-1,  1,1,-1,
        1,-1,1,  1,1,-1,  1,1,1,

        // Esquerda
        -1,-1,-1,  -1,-1,1,  -1,1,1,
        -1,-1,-1,  -1,1,1,  -1,1,-1,

        // Topo
        -1,1,1,  1,1,1,  1,1,-1,
        -1,1,1,  1,1,-1,  -1,1,-1,

        // Base
        -1,-1,-1,  1,-1,-1,  1,-1,1,
        -1,-1,-1,  1,-1,1,  -1,-1,1
    ]);

    skybox.buffer = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, skybox.buffer);

    gl.bufferData(
        gl.ARRAY_BUFFER,
        vertices,
        gl.STATIC_DRAW
    );

    // Cria a textura cubemap
    skybox.texture = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_CUBE_MAP, skybox.texture);

    gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR
    );

    gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_MAG_FILTER,
        gl.LINEAR
    );

    gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE
    );

    gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE
    );

    // Carrega a imagem original
    var image = new Image();

    image.onload = function() {
        var faceSize = image.width / 4;

        if (
            image.width % 4 !== 0 ||
            image.height % 3 !== 0 ||
            image.width / 4 !== image.height / 3
        ) {
            console.error("Formato de cubemap inválido!");
            return;
        }

        // Posições das seis faces: [coluna, linha]
        var faces = [
            [gl.TEXTURE_CUBE_MAP_POSITIVE_X, 2, 1],
            [gl.TEXTURE_CUBE_MAP_NEGATIVE_X, 0, 1],
            [gl.TEXTURE_CUBE_MAP_POSITIVE_Y, 1, 0],
            [gl.TEXTURE_CUBE_MAP_NEGATIVE_Y, 1, 2],
            [gl.TEXTURE_CUBE_MAP_POSITIVE_Z, 1, 1],
            [gl.TEXTURE_CUBE_MAP_NEGATIVE_Z, 3, 1]
        ];

        faces.forEach(function(face) {
            var canvas = document.createElement("canvas");

            canvas.width = faceSize;
            canvas.height = faceSize;

            var ctx = canvas.getContext("2d");

            ctx.drawImage(
                image,
                face[1] * faceSize,
                face[2] * faceSize,
                faceSize,
                faceSize,
                0,
                0,
                faceSize,
                faceSize
            );

            gl.bindTexture(
                gl.TEXTURE_CUBE_MAP,
                skybox.texture
            );

            gl.texImage2D(
                face[0],
                0,
                gl.RGBA,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                canvas
            );
        });

        console.log("Skybox cubemap carregado!");
    };

    image.onerror = function() {
        console.error("Erro ao carregar textura do skybox!");
    };

    loadSkyboxTexture();
}


function drawSkybox(projection, view) {
    // Aguarda o carregamento das seis faces
    if (!skybox.ready) return;

    gl.disable(gl.CULL_FACE);

    gl.useProgram(skybox.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, skybox.buffer);

    var positionLocation = gl.getAttribLocation(
        skybox.program,
        "position"
    );

    gl.enableVertexAttribArray(positionLocation);

    gl.vertexAttribPointer(
        positionLocation,
        3,
        gl.FLOAT,
        false,
        0,
        0
    );

    // Remove a translação da câmera
    var skyView = math.clone(view);

    skyView.set([0, 3], 0);
    skyView.set([1, 3], 0);
    skyView.set([2, 3], 0);

    var projectionLocation = gl.getUniformLocation(
        skybox.program, "projection"
    );

    var viewLocation = gl.getUniformLocation(
        skybox.program, "view"
    );

    var textureLocation = gl.getUniformLocation(
        skybox.program, "skyboxTexture"
    );

    gl.uniformMatrix4fv(
        projectionLocation,
        false,
        math.flatten(math.transpose(projection))._data
    );

    gl.uniformMatrix4fv(
        viewLocation,
        false,
        math.flatten(math.transpose(skyView))._data
    );

    gl.activeTexture(gl.TEXTURE0);

    gl.bindTexture(
        gl.TEXTURE_CUBE_MAP,
        skybox.texture
    );

    gl.uniform1i(textureLocation, 0);

    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);

    gl.drawArrays(gl.TRIANGLES, 0, 36);

    gl.depthMask(true);
    gl.depthFunc(gl.LESS);

    gl.enable(gl.CULL_FACE);
}

function loadSkyboxTexture() {
    skybox.texture = gl.createTexture();

    gl.bindTexture(
        gl.TEXTURE_CUBE_MAP,
        skybox.texture
    );

    gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR
    );

    gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_MAG_FILTER,
        gl.LINEAR
    );

    gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE
    );

    gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE
    );

    var faces = [
        [gl.TEXTURE_CUBE_MAP_POSITIVE_X, "rt"],
        [gl.TEXTURE_CUBE_MAP_NEGATIVE_X, "lf"],
        [gl.TEXTURE_CUBE_MAP_POSITIVE_Y, "up"],
        [gl.TEXTURE_CUBE_MAP_NEGATIVE_Y, "dn"],
        [gl.TEXTURE_CUBE_MAP_POSITIVE_Z, "bk"],
        [gl.TEXTURE_CUBE_MAP_NEGATIVE_Z, "ft"]
    ];

    var loaded = 0;

    faces.forEach(function(face) {
        var image = new Image();

        image.onload = function() {
            gl.bindTexture(
                gl.TEXTURE_CUBE_MAP,
                skybox.texture
            );

            gl.texImage2D(
                face[0],
                0,
                gl.RGBA,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                image
            );

            loaded++;

            console.log(
                "Face carregada:",
                face[1]
            );

            if (loaded === 6) {
                skybox.ready = true;
                console.log("Skybox completamente carregado!");
            }
        };

        image.onerror = function() {
            console.error("Erro ao carregar face:", face[1]);
        };

        image.src = "textures/skybox/sky_" + face[1] + ".png";
    });
}