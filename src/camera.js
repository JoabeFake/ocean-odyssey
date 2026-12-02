var camera = {
    distance: 45,
    targetDistance: 45,

    orbit: 0,
    pitch: 0.30,

    currentOrbit: 0,
    currentPitch: 0.49,
    currentShipRotation: 0,

    sensitivity: 0.0025,
    zoomSpeed: 1,
    smoothness: 5
};

function getCameraPosition(target, rotation, deltaTime) {

    var factor = 1 - Math.exp(
        -camera.smoothness * deltaTime
    );

    // Suaviza a rotação da câmera controlada pelo mouse
    var difference = camera.orbit - camera.currentOrbit;

    difference = Math.atan2(
        Math.sin(difference),
        Math.cos(difference)
    );

    camera.currentOrbit += difference * factor;

    // Suaviza a inclinação
    camera.currentPitch +=
        (camera.pitch - camera.currentPitch) * factor;

    // Suaviza o acompanhamento da rotação do barco
    var shipDifference =
        rotation - camera.currentShipRotation;

    shipDifference = Math.atan2(
        Math.sin(shipDifference),
        Math.cos(shipDifference)
    );

    camera.currentShipRotation +=
        shipDifference * factor;

    // Suaviza o zoom
    camera.distance +=
        (camera.targetDistance - camera.distance) * factor;

    // Combina a rotação suave do barco com a órbita do mouse
    var angle = camera.currentShipRotation + camera.currentOrbit;

    var horizontalDistance =
        camera.distance * Math.cos(camera.currentPitch);

    return [
        target[0] + Math.sin(angle) * horizontalDistance,
        target[1] + Math.sin(camera.currentPitch) * camera.distance,
        target[2] - Math.cos(angle) * horizontalDistance
    ];
}

function setupCameraControls(canvas) {
    var dragging = false;
    var lastX = 0;
    var lastY = 0;

    canvas.addEventListener("mousedown", function(event) {
        if (event.button !== 0) return;

        dragging = true;
        lastX = event.clientX;
        lastY = event.clientY;
    });

    window.addEventListener("mouseup", function() {
        dragging = false;
    });

    window.addEventListener("mousemove", function(event) {
        if (!dragging) return;

        var deltaX = event.clientX - lastX;
        var deltaY = event.clientY - lastY;

        camera.orbit += deltaX * camera.sensitivity;
        camera.pitch += deltaY * camera.sensitivity;

        camera.pitch = Math.max(
            0.1,
            Math.min(1.2, camera.pitch)
        );

        lastX = event.clientX;
        lastY = event.clientY;
    });

    canvas.addEventListener("wheel", function(event) {
        event.preventDefault();

        camera.distance +=
            Math.sign(event.deltaY) * camera.zoomSpeed;

        camera.targetDistance = Math.max(
            10,
            Math.min(100, camera.distance)
        );
    }, { passive: false });
}

function createCamera(pos, target, up) {
    var zc = math.subtract(pos, target);
    zc = math.divide(zc, math.norm(zc));

    // var yt = math.subtract(up, pos);
    // yt = math.divide(yt, math.norm(yt));

    var xc = math.cross(up, zc);
    xc = math.divide(xc, math.norm(xc));

    var yc = math.cross(zc, xc);
    yc = math.divide(yc, math.norm(yc));

    // var mt = math.inv(
    //     math.transpose(math.matrix([xc, yc, zc]))
    // );

    var mt = math.matrix([xc, yc, zc]);

    mt = math.resize(mt, [4, 4], 0);
    mt._data[3][3] = 1;

    var mov = math.matrix([
        [1, 0, 0, -pos[0]],
        [0, 1, 0, -pos[1]],
        [0, 0, 1, -pos[2]],
        [0, 0, 0, 1]
    ]);

    return math.multiply(mt, mov);
}
