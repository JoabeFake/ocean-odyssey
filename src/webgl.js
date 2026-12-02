// import { ship } from "ship.js";

var teximg = [];
var texSrc = ["gato.jpg", "cachorro.png"];
var loadTexs = 0;
var gl;
var prog;
// var df = 2.0;
// var campos = [30, 30, 0];

var lastFrameTime = 0;

var shipMesh = null;
var shipTexture = null;

// var angle = 0;

var sun = {
    angle: 0,
    speed: 0.03,
    height: 0.8,
    radius: 0.6
}

function updateSun(deltaTime) {
    sun.angle += sun.speed * deltaTime;

    var x = Math.sin(sun.angle) * sun.radius;
    var y = sun.height;
    var z = Math.cos(sun.angle) * sun.radius;

    var direction = math.matrix([x, y, z]);
    var length = Math.sqrt(x*x + y*y + z*z);

    direction = math.divide(direction, length);

    var lightDirectionPtr = gl.getUniformLocation(
        prog,
        "lightDirection"
    );

    gl.uniform3fv(
        lightDirectionPtr,
        direction.toArray()
    );
}

function getGL(canvas) {
    gl = canvas.getContext("webgl");
    if (gl) return gl;

    gl = canvas.getContext("experimental-webgl");
    if (gl) return gl;

    alert("Contexto WebGL inexistente! Troque de navegador!");
    return false;
}

function createShader(gl, shaderType, shaderSrc) {
    var shader = gl.createShader(shaderType);

    gl.shaderSource(shader, shaderSrc);
    gl.compileShader(shader);

    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.log(
            shaderType === gl.VERTEX_SHADER
                ? "Vertex shader compilado!"
                : "Fragment shader compilado!"
        );

        return shader;
    }

    console.error(
        "Erro de compilação:",
        shaderType === gl.VERTEX_SHADER
            ? "VERTEX SHADER"
            : "FRAGMENT SHADER"
    );

    console.error(gl.getShaderInfoLog(shader));

    gl.deleteShader(shader);
    return null;
}

function createProgram(gl, vtxShader, fragShader) {
    var program = gl.createProgram();

    gl.attachShader(program, vtxShader);
    gl.attachShader(program, fragShader);

    gl.linkProgram(program);

    var linked = gl.getProgramParameter(
        program,
        gl.LINK_STATUS
    );

    if (!linked) {
        console.error("ERRO DE LINKAGEM:");
        console.error(gl.getProgramInfoLog(program));

        console.log("Vertex shader:", vtxShader);
        console.log("Fragment shader:", fragShader);

        gl.deleteProgram(program);
        return null;
    }

    console.log("Programa WebGL vinculado com sucesso!");

    return program;
}

function init() {
    console.log("carregando imagens")

    for (let i = 0; i < texSrc.length; i++) {
        teximg[i] = new Image();
        
        teximg[i].onload = function(){
            console.log("Imagem carregada: " + texSrc[i]);

            loadTexs++;
            loadTextures();
        };

        teximg[i].onerror = function(){
            console.error("Não foi possível carregar: " + texSrc[i]);
        }

        teximg[i].src = texSrc[i];
    }
}

function loadTextures() {
    if (loadTexs === texSrc.length) {
        initGL();

        if (!prog) {
            console.error("Inicialização interrompida: programa WebGL inválido.");
            return;
        }

        configScene();

        createOcean(gl);

        setupCameraControls(gl.canvas);

        loadOBJ(gl, "models/ship-large.obj")
            .then(function(mesh) {
                shipMesh = mesh;

                return loadShipTexture(
                    gl,
                    "textures/colormap.png"
                );
            })
            .then(function(texture) {
                shipTexture = texture;

                console.log("Navio e textura carregados!");

                // Começa a animação somente uma vez.
                lastFrameTime = 0;
                requestAnimationFrame(draw);
            })
            .catch(function(error) {
                console.error("Erro ao carregar o navio:", error);
            });
    }
}


function drawShip() {
    if (!shipMesh || !shipTexture) {
        return;
    }

    var foamLocation = gl.getAttribLocation(prog, "foamHeight");

    if (foamLocation >= 0) {
        gl.disableVertexAttribArray(foamLocation);
        gl.vertexAttrib1f(foamLocation, 0.0);
    }

    // Posições dos vértices.
    var positionLocation = gl.getAttribLocation(
        prog,
        "position"
    );

    gl.bindBuffer(
        gl.ARRAY_BUFFER,
        shipMesh.positionBuffer
    );

    gl.vertexAttribPointer(
        positionLocation,
        3,
        gl.FLOAT,
        false,
        0,
        0
    );

    gl.enableVertexAttribArray(positionLocation);

    // Coordenadas da textura.
    var texCoordLocation = gl.getAttribLocation(
        prog,
        "texCoord"
    );

    gl.bindBuffer(
        gl.ARRAY_BUFFER,
        shipMesh.texCoordBuffer
    );

    gl.vertexAttribPointer(
        texCoordLocation,
        2,
        gl.FLOAT,
        false,
        0,
        0
    );

    gl.enableVertexAttribArray(texCoordLocation);

    // Normais.
    var normalLocation = gl.getAttribLocation(
        prog,
        "normal"
    );

    gl.bindBuffer(
        gl.ARRAY_BUFFER,
        shipMesh.normalBuffer
    );

    gl.vertexAttribPointer(
        normalLocation,
        3,
        gl.FLOAT,
        false,
        0,
        0
    );

    gl.enableVertexAttribArray(normalLocation);

    // Textura do navio.
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shipTexture);

    var textureLocation = gl.getUniformLocation(
        prog,
        "tex"
    );

    gl.uniform1i(textureLocation, 0);

    // Desenha todos os triângulos.
    gl.drawArrays(
        gl.TRIANGLES,
        0,
        shipMesh.vertexCount
    );
}

function loadShipTexture(gl, url) {
    return new Promise(function(resolve, reject) {
        var image = new Image();

        image.onload = function() {
            var texture = gl.createTexture();

            gl.bindTexture(gl.TEXTURE_2D, texture);

            gl.pixelStorei(
                gl.UNPACK_FLIP_Y_WEBGL,
                true
            );

            gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGBA,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                image
            );

            gl.texParameteri(
                gl.TEXTURE_2D,
                gl.TEXTURE_MIN_FILTER,
                gl.LINEAR
            );

            gl.texParameteri(
                gl.TEXTURE_2D,
                gl.TEXTURE_MAG_FILTER,
                gl.LINEAR
            );

            gl.texParameteri(
                gl.TEXTURE_2D,
                gl.TEXTURE_WRAP_S,
                gl.CLAMP_TO_EDGE
            );

            gl.texParameteri(
                gl.TEXTURE_2D,
                gl.TEXTURE_WRAP_T,
                gl.CLAMP_TO_EDGE
            );

            resolve(texture);
        };

        image.onerror = function() {
            reject(new Error("Erro ao carregar a textura: " + url));
        };

        image.src = url;
    });
}

function initGL() {
    var canvas = document.getElementById("glcanvas1");

    gl = getGL(canvas);
    if (gl) {
        //Inicializa shaders
        var vtxShSrc = document.getElementById("vertex-shader").text;
        var fragShSrc = document.getElementById("frag-shader").text;

        var vtxShader = createShader(gl, gl.VERTEX_SHADER, vtxShSrc);
        var fragShader = createShader(gl, gl.FRAGMENT_SHADER, fragShSrc);
        
        if (!vtxShader || !fragShader) {
            console.error("Falha na compilação dos shaders.");
            return;
        }

        prog = createProgram(gl, vtxShader, fragShader);

        if (!prog) {
            console.error("Não foi possível inicializar os shaders.");
            return;
        }

        gl.useProgram(prog);

        setupControls();

        setupSkybox();

        //Inicializa Área de Desenho: Viewport e cor de limpeza
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
        gl.clearColor(0, 0, 0, 1);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        gl.frontFace(gl.CCW);
    }
}

function configScene() {
    var lightDirectionPtr = gl.getUniformLocation(
        prog,
        "lightDirection"
    );

    // Direção do sol: lateral, acima e um pouco à frente.
    gl.uniform3fv(
        lightDirectionPtr,
        [0.4, 0.8, 0.3]
    );

    var lightColorPtr = gl.getUniformLocation(
        prog,
        "lightColor"
    );

    // Luz solar levemente quente.
    gl.uniform3fv(
        lightColorPtr,
        [1.0, 0.96, 0.88]
    );

    var lightposPtr = gl.getUniformLocation(
        prog,
        "lightpos"
    );

    gl.uniform3fv(lightposPtr, [0.25, 0.0, 0.5]);
}

function createPerspective(fovy, aspect, near, far){
    fovy = fovy * Math.PI / 180.0;
    
    var fy = 1 / math.tan(fovy/2.0);
    var fx = fy / aspect;
    var B = -2 * far * near / (far - near);
    var A = -(far + near) / (far - near);

    var proj = math.matrix([
        [fx, 0.0, 0.0, 0.0],
        [0.0, fy, 0.0, 0.0],
        [0.0, 0.0, A, B],
        [0.0, 0.0, -1.0, 0.0]]);

    return proj;
}

function draw(timestamp){
    if(!lastFrameTime){
        lastFrameTime = timestamp;
    }

    var deltaTime = (timestamp - lastFrameTime) / 1000;
    deltaTime = Math.min(deltaTime, 0.05);
    lastFrameTime = timestamp

    updateShip(keys, deltaTime);

    // Atualiza as ilhas próximas ao barco.
    updateIslandChunks(gl, ship.position);

    // Verifica colisões com as ilhas.
    resolveIslandCollision(ship, 5);

    var shipCameraTarget = [
        ship.position[0],
        ship.position[1] + ship.bob + ship.waveOffset,
        ship.position[2]
    ];

    var cameraPosition = getCameraPosition(
        shipCameraTarget,
        ship.rotation,
        deltaTime
    );

    var cam = createCamera(
        cameraPosition,
        shipCameraTarget,
        [0, 1, 0]
    );

    var mproj = createPerspective(
        45,
        gl.canvas.width / gl.canvas.height,
        0.1,
        1000
    );

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    var transfprojPtr = gl.getUniformLocation(prog, "transfproj");
    var transfPtr = gl.getUniformLocation(prog, "transf");
    var camposPtr = gl.getUniformLocation(prog, "campos");

    gl.uniform3fv(camposPtr, cameraPosition);

    // Atualiza a posição dos chunks ao redor do navio.
    updateOceanChunks(gl, ship.position);
    updateOceanLOD(gl, ship.position);
    // Atualiza as ondas
    updateOcean(gl, timestamp / 1000);

    var oceanTime = timestamp / 1000;

    // Altura da onda exatamente na posição do barco.
    var targetWaveHeight = getOceanWaveHeight(
        ship.position[0],
        ship.position[2],
        oceanTime
    );

    // Inicializa o deslocamento na primeira execução.
    if (ship.waveOffset === undefined) {
        ship.waveOffset = targetWaveHeight;
    }

    // Suaviza o movimento vertical.
    var waveFollow = 1 - Math.exp(-4.0 * deltaTime);

    ship.waveOffset +=
        (targetWaveHeight - ship.waveOffset) * waveFollow;

    // Tempo atual do oceano
    var oceanTime = timestamp / 1000;

    // Distância entre os pontos usados para calcular a inclinação
    var sampleDistance = 8;

    // Direção para a frente do navio
    var forwardX = Math.sin(ship.rotation);
    var forwardZ = -Math.cos(ship.rotation);

    // Direção para a direita do navio
    var rightX = Math.cos(ship.rotation);
    var rightZ = Math.sin(ship.rotation);

    // Altura da onda na frente e atrás
    var frontHeight = getOceanWaveHeight(
        ship.position[0] + forwardX * sampleDistance,
        ship.position[2] + forwardZ * sampleDistance,
        oceanTime
    );

    var backHeight = getOceanWaveHeight(
        ship.position[0] - forwardX * sampleDistance,
        ship.position[2] - forwardZ * sampleDistance,
        oceanTime
    );

    // Altura da onda à direita e à esquerda
    var rightHeight = getOceanWaveHeight(
        ship.position[0] + rightX * sampleDistance,
        ship.position[2] + rightZ * sampleDistance,
        oceanTime
    );

    var leftHeight = getOceanWaveHeight(
        ship.position[0] - rightX * sampleDistance,
        ship.position[2] - rightZ * sampleDistance,
        oceanTime
    );

    // Inclinação longitudinal
    var targetWavePitch = Math.atan2(
        (frontHeight - backHeight) * 5.0,
        sampleDistance * 3
    );

    // Inclinação lateral
    var targetWaveRoll = Math.atan2(
        (rightHeight - leftHeight) * 5.0,
        sampleDistance * 32
    );

    // Limites maiores de inclinação
    targetWavePitch = Math.max(-0.55, Math.min(0.55, targetWavePitch));
    targetWaveRoll = Math.max(-0.45, Math.min(0.45, targetWaveRoll));

    // Acompanhar as ondas mais rapidamente
    var waveRotationFollow = 1 - Math.exp(-5.0 * deltaTime);

    ship.wavePitch += (targetWavePitch - ship.wavePitch) * waveRotationFollow;
    ship.waveRoll += (targetWaveRoll - ship.waveRoll) * waveRotationFollow;
    
    // Matriz de visualização e projeção
    var viewProjection = math.multiply(mproj, cam);
    // Matriz identidade para o oceano
    var identity = math.identity(4);

    drawSkybox(mproj, cam);

    gl.useProgram(prog);

    updateSun(deltaTime);

    gl.uniformMatrix4fv(
        transfprojPtr,
        false,
        math.flatten(math.transpose(viewProjection))._data
    );

    gl.uniformMatrix4fv(
        transfPtr,
        false,
        math.flatten(math.transpose(identity))._data
    );

    gl.uniform3fv(camposPtr, cameraPosition);
    
    drawOcean(gl);

    islands.forEach(function(island) {
        drawIsland(gl, viewProjection, island);
    });

    var cos = Math.cos(ship.rotation);
    var sin = Math.sin(ship.rotation);

    var rotationMatrix = math.matrix([
        [cos, 0, -sin, 0],
        [0, 1, 0, 0],
        [sin, 0, cos, 0],
        [0, 0, 0, 1]
    ])

    var translationMatrix = math.matrix([
        [1, 0, 0, ship.position[0]],
        [0, 1, 0, ship.position[1] + ship.bob + ship.waveOffset],
        [0, 0, 1, ship.position[2]],
        [0, 0, 0, 1]
    ])

    // Inclinação lateral: curvas + ondas
    var totalRoll = ship.roll + ship.waveRoll;

    var rollCos = Math.cos(totalRoll);
    var rollSin = Math.sin(totalRoll);

    var rollMatrix = math.matrix([
        [rollCos, -rollSin, 0, 0],
        [rollSin,  rollCos, 0, 0],
        [0,        0,       1, 0],
        [0,        0,       0, 1]
    ]);

    // Inclinação longitudinal: ondas
    var pitchCos = Math.cos(ship.wavePitch);
    var pitchSin = Math.sin(ship.wavePitch);

    var pitchMatrix = math.matrix([
        [1, 0,        0,       0],
        [0, pitchCos, -pitchSin, 0],
        [0, pitchSin, pitchCos,  0],
        [0, 0,        0,       1]
    ]);

    var modelMatrix = math.multiply(
        translationMatrix,
        math.multiply(
            rotationMatrix,
            math.multiply(rollMatrix, pitchMatrix)
        )
    );

    var transformProjection = math.multiply(
        mproj, math.multiply(cam, modelMatrix)
    );

    var transfprojPtr = gl.getUniformLocation(prog, "transfproj");

    gl.uniformMatrix4fv(
        transfprojPtr,
        false,
        math.flatten(math.transpose(transformProjection))._data
    );

    var transfPtr = gl.getUniformLocation(prog, "transf");

    gl.uniformMatrix4fv(
        transfPtr,
        false,
        math.flatten(math.transpose(modelMatrix))._data
    );

    var camposPtr = gl.getUniformLocation(prog, "campos");

    gl.uniform3fv(camposPtr, cameraPosition);

    var useFoamLocation = gl.getUniformLocation(prog, "useFoam");
    gl.uniform1f(useFoamLocation, 0.0);

    drawShip()

    requestAnimationFrame(draw);
}