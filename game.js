
import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// ==============================
// THE ABANDONED - GAME ENGINE
// ==============================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020204);
scene.fog = new THREE.FogExp2(0x080808, 0.035);

const camera = new THREE.PerspectiveCamera(
    75, window.innerWidth / window.innerHeight, 0.1, 100
);

camera.position.set(0, 1.7, 12);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

// ==============================
// LIGHTING
// ==============================

scene.add(new THREE.AmbientLight(0x252536, 0.5));

const moon = new THREE.DirectionalLight(0x526080, 0.5);
moon.position.set(5, 10, 5);
scene.add(moon);

const flashlight = new THREE.SpotLight(
    0xffffff, 35, 23, Math.PI / 7, 0.4, 1
);

camera.add(flashlight);
flashlight.position.set(0, 0, 0);
flashlight.target.position.set(0, 0, -1);
camera.add(flashlight.target);
scene.add(camera);

// ==============================
// MATERIALS
// ==============================

const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0x292323,
    roughness: 1
});

const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0x171717,
    roughness: 1
});

const redMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b0000,
    emissive: 0x330000
});

// ==============================
// MANSION ENVIRONMENT
// ==============================

const walls = [];

function createWall(x, y, z, width, height, depth) {
    const wall = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        wallMaterial
    );

    wall.position.set(x, y, z);
    wall.castShadow = true;
    wall.receiveShadow = true;

    scene.add(wall);

    walls.push({
        x, z, width, depth
    });

    return wall;
}

const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    floorMaterial
);

floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Mansion outer walls
createWall(0, 2, -20, 40, 4, 1);
createWall(0, 2, 20, 40, 4, 1);
createWall(-20, 2, 0, 1, 4, 40);
createWall(20, 2, 0, 1, 4, 40);

// Interior walls and corridor obstacles
createWall(-10, 2, -8, 1, 4, 15);
createWall(10, 2, -8, 1, 4, 15);
createWall(-10, 2, 10, 12, 4, 1);
createWall(10, 2, 10, 12, 4, 1);

createWall(0, 2, -5, 12, 4, 1);
createWall(-5, 2, 4, 1, 4, 8);
createWall(5, 2, 4, 1, 4, 8);

// ==============================
// FURNITURE
// ==============================

function createFurniture(x, z) {
    const table = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.8, 1),
        wallMaterial
    );

    table.position.set(x, 0.4, z);
    table.castShadow = true;
    scene.add(table);
}

createFurniture(-14, -12);
createFurniture(14, -12);
createFurniture(-14, 13);
createFurniture(14, 13);

// ==============================
// PLAYER
// ==============================

const player = {
    health: 100,
    stamina: 100,
    battery: 100,
    keys: 0,
    speed: 3,
    crouching: false
};

const keysPressed = {};

let active = false;
let ended = false;
let lastTime = performance.now();
let messageTimer = 0;

const playerRadius = 0.45;

function showMessage(text) {
    document.getElementById('message').textContent = text;
    messageTimer = 2;
}

function updateHUD() {
    document.getElementById('health').textContent =
        Math.ceil(player.health);

    document.getElementById('stamina').textContent =
        Math.ceil(player.stamina);

    document.getElementById('battery').textContent =
        Math.ceil(player.battery);

    document.getElementById('keys').textContent =
        player.keys + ' / 3';
}

function collides(x, z, radius = playerRadius) {
    if (Math.abs(x) > 18.5 || Math.abs(z) > 18.5)
        return true;

    return walls.some(w => {
        const nearestX = THREE.MathUtils.clamp(
            x, w.x - w.width / 2, w.x + w.width / 2
        );

        const nearestZ = THREE.MathUtils.clamp(
            z, w.z - w.depth / 2, w.z + w.depth / 2
        );

        const dx = x - nearestX;
        const dz = z - nearestZ;

        return dx * dx + dz * dz < radius * radius;
    });
}

// ==============================
// COLLECTIBLE KEYS
// ==============================

const collectibleKeys = [];

function createKey(x, z) {
    const group = new THREE.Group();

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.07, 8, 16),
        new THREE.MeshStandardMaterial({
            color: 0xffcc44,
            metalness: 0.8,
            roughness: 0.2,
            emissive: 0x664400
        })
    );

    group.add(ring);

    const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.35, 0.12),
        ring.material
    );

    handle.position.y = -0.3;
    group.add(handle);

    group.position.set(x, 1, z);
    scene.add(group);

    collectibleKeys.push(group);
}

createKey(-15, -15);
createKey(14, 4);
createKey(-14, 14);

// ==============================
// EXIT DOOR
// ==============================

const exitDoor = new THREE.Mesh(
    new THREE.BoxGeometry(3, 3.5, 0.5),
    redMaterial
);

exitDoor.position.set(0, 1.75, -18);
scene.add(exitDoor);

// ==============================
// HORROR MONSTER
// ==============================

const monster = new THREE.Group();

const monsterMaterial = new THREE.MeshStandardMaterial({
    color: 0x090909,
    roughness: 1
});

const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 1.2, 4, 8),
    monsterMaterial
);

body.position.y = 1.25;
monster.add(body);

const eyeMaterial = new THREE.MeshBasicMaterial({
    color: 0xff0000
});

for (const x of [-0.2, 0.2]) {
    const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 8),
        eyeMaterial
    );

    eye.position.set(x, 2.1, -0.48);
    monster.add(eye);
}

monster.position.set(0, 0, -12);
scene.add(monster);

const patrolPoints = [
    new THREE.Vector3(0, 0, -12),
    new THREE.Vector3(14, 0, -12),
    new THREE.Vector3(14, 0, 5),
    new THREE.Vector3(-14, 0, 5),
    new THREE.Vector3(-14, 0, -12)
];

let patrolIndex = 0;
let chasing = false;

// ==============================
// MONSTER AI
// ==============================

function updateMonster(delta) {
    const distance = monster.position.distanceTo(
        camera.position
    );

    if (distance < 12) {
        chasing = true;
    }

    if (distance > 18) {
        chasing = false;
    }

    let destination;

    if (chasing) {
        destination = camera.position.clone();
        destination.y = 0;
    } else {
        destination = patrolPoints[patrolIndex];

        if (monster.position.distanceTo(destination) < 1) {
            patrolIndex =
                (patrolIndex + 1) % patrolPoints.length;
        }
    }

    const direction = new THREE.Vector3()
        .subVectors(destination, monster.position);

    direction.y = 0;

    if (direction.length() > 0.1) {
        direction.normalize();

        const speed = chasing ? 3.5 : 1.5;

        monster.position.addScaledVector(
            direction, speed * delta
        );

        monster.rotation.y = Math.atan2(
            direction.x, direction.z
        );
    }

    // Enemy catches player
    if (distance < 1.4) {
        endGame(false);
    }
}

// ==============================
// INPUT
// ==============================

document.addEventListener('keydown', e => {
    keysPressed[e.code] = true;

    if (e.code === 'KeyF' && active) {
        if (player.battery > 0) {
            flashlight.visible = !flashlight.visible;
        }
    }

    if (e.code === 'KeyE' && active) {
        interact();
    }

    if (e.code === 'Escape' && active) {
        showPause();
    }
});

document.addEventListener('keyup', e => {
    keysPressed[e.code] = false;
});

document.addEventListener('mousemove', e => {
    if (!active ||
        document.pointerLockElement !== renderer.domElement)
        return;

    camera.rotation.order = 'YXZ';

    camera.rotation.y -= e.movementX * 0.002;
    camera.rotation.x -= e.movementY * 0.002;

    camera.rotation.x = THREE.MathUtils.clamp(
        camera.rotation.x, -1.45, 1.45
    );
});

// ==============================
// PLAYER MOVEMENT
// ==============================

function updatePlayer(delta) {
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3()
        .crossVectors(forward, new THREE.Vector3(0, 1, 0))
        .negate();

    let movement = new THREE.Vector3();

    if (keysPressed.KeyW) movement.add(forward);
    if (keysPressed.KeyS) movement.sub(forward);
    if (keysPressed.KeyA) movement.sub(right);
    if (keysPressed.KeyD) movement.add(right);

    const crouching = keysPressed.ControlLeft ||
                      keysPressed.ControlRight;

    const running = keysPressed.ShiftLeft &&
                    player.stamina > 0 &&
                    !crouching;

    let speed = crouching ? 1.5 :
                running ? 6 : 3;

    if (running && movement.length() > 0) {
        player.stamina -= 25 * delta;
    } else {
        player.stamina += 15 * delta;
    }

    player.stamina = THREE.MathUtils.clamp(
        player.stamina, 0, 100
    );

    if (movement.length() > 0) {
        movement.normalize().multiplyScalar(speed * delta);

        const nextX = camera.position.x + movement.x;
        const nextZ = camera.position.z + movement.z;

        if (!collides(nextX, camera.position.z))
            camera.position.x = nextX;

        if (!collides(camera.position.x, nextZ))
            camera.position.z = nextZ;
    }

    camera.position.y = crouching ? 1 : 1.7;

    // Flashlight battery
    if (flashlight.visible) {
        player.battery -= delta * 2;

        if (player.battery <= 0) {
            player.battery = 0;
            flashlight.visible = false;
            showMessage("FLASHLIGHT BATTERY EMPTY!");
        }
    }

    // Collect keys
    collectibleKeys.forEach((key, index) => {
        key.rotation.y += delta;

        if (key.position.distanceTo(camera.position) < 1.5) {
            scene.remove(key);
            collectibleKeys.splice(index, 1);
            player.keys++;
            showMessage("KEY COLLECTED!");
        }
    });

    updateHUD();
}

// ==============================
// INTERACTIONS
// ==============================

function interact() {
    const distance = camera.position.distanceTo(
        new THREE.Vector3(0, 1.75, -18)
    );

    if (distance < 3) {
        if (player.keys >= 3) {
            endGame(true);
        } else {
            showMessage("YOU NEED ALL 3 KEYS!");
        }
    } else {
        showMessage("NOTHING TO INTERACT WITH");
    }
}

// ==============================
// GAME END
// ==============================

function endGame(won) {
    if (ended) return;

    ended = true;
    active = false;

    document.exitPointerLock?.();

    document.getElementById('hud').classList.add('hidden');

    const end = document.getElementById('endScreen');
    end.classList.remove('hidden');

    document.getElementById('endTitle').textContent =
        won ? 'YOU ESCAPED!' : 'GAME OVER';

    document.getElementById('endMessage').textContent =
        won
        ? 'You escaped the abandoned mansion.'
        : 'The creature found you in the darkness.';
}

// ==============================
// PAUSE MENU
// ==============================

function showPause() {
    if (!active) return;

    active = false;

    const overlay = document.createElement('div');
    overlay.id = 'pauseScreen';
    overlay.className = 'screen';

    overlay.innerHTML = `
        <h1>PAUSED</h1>
        <button id="resumeBtn">RESUME</button>
        <button id="pauseRestartBtn">RESTART</button>
    `;

    document.body.appendChild(overlay);

    document.getElementById('resumeBtn').onclick = () => {
        overlay.remove();
        renderer.domElement.requestPointerLock();
    };

    document.getElementById('pauseRestartBtn').onclick = () => {
        location.reload();
    };
}

document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === renderer.domElement) {
        active = true;
        document.getElementById('menu').classList.add('hidden');
        document.getElementById('hud').classList.remove('hidden');
        document.getElementById('pauseScreen')?.remove();
    } else if (!ended && !document.getElementById('menu').classList.contains('hidden')) {
        active = false;
    } else if (!ended) {
        active = false;
    }
});

// ==============================
// START AND RESTART
// ==============================

document.getElementById('startBtn').onclick = () => {
    renderer.domElement.requestPointerLock();
};

document.getElementById('restartBtn').onclick = () => {
    location.reload();
};

// ==============================
// MAIN GAME LOOP
// ==============================

function animate(now) {
    requestAnimationFrame(animate);

    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (active && !ended) {
        updatePlayer(delta);
        updateMonster(delta);

        if (messageTimer > 0) {
            messageTimer -= delta;

            if (messageTimer <= 0) {
                document.getElementById('message').textContent = '';
            }
        }
    }

    renderer.render(scene, camera);
}

requestAnimationFrame(animate);

// ==============================
// RESPONSIVE DISPLAY
// ==============================

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
});
