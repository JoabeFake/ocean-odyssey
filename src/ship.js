var ship = {
    position: [0, -1, 0],
    rotation: 0,
    speed: 64.0,
    turnSpeed: 1.5,

    tilt: 0,
    targetTilt: 0,

    roll: 0,
    rollTime: 0,

    bobTime: 0,
    bob: 0,

    wavePitch: 0,
    waveRoll: 0
};

function updateShip(keys, deltaTime) {
    var turnInput = 0;

    if (keys["a"]) {turnInput -= 1}
    if (keys["d"]) {turnInput += 1}

    ship.rotation += ship.turnSpeed * turnInput * deltaTime;

    var turnIntensity = Math.abs(turnInput);
    var maxTilt = 0.07;

    ship.targetTilt = turnInput * maxTilt;

    var tiltSmoothness = 2.0

    var factor = 1 - Math.exp(-tiltSmoothness * deltaTime)

    ship.tilt += (ship.targetTilt - ship.tilt) * factor;

    var turnRoll = turnInput * 0.10;

    ship.rollTime += deltaTime;
    ship.bobTime += deltaTime;

    var waveRoll = Math.sin(ship.rollTime * 1.2) * 0.025

    var rollTarget = turnRoll + waveRoll

    var factor = 1 - Math.exp(-2.5 * deltaTime);

    ship.roll += (rollTarget - ship.roll) * factor;

    var bobTarget = Math.sin(ship.bobTime * 1.5) * 0.035;

    ship.bob += (bobTarget - ship.bob) * factor;

    var directionX = -Math.sin(ship.rotation);
    var directionZ = Math.cos(ship.rotation);

    if (keys["w"]) {
        ship.position[0] += directionX * ship.speed * deltaTime;
        ship.position[2] += directionZ * ship.speed * deltaTime;
    }

    if (keys["s"]) {
        ship.position[0] -= directionX * ship.speed * deltaTime;
        ship.position[2] -= directionZ * ship.speed * deltaTime;
    }
}
