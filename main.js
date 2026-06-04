import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// =========================
// CONFIGURACIÓN DEL ESP32
// =========================
const ESP32_URL = "https://courier-lemon-tamale.ngrok-free.dev";

// =========================
// ESCENA 3D
// =========================
const canvas = document.getElementById("canvas3d");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202020);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(5, 4, 7);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// =========================
// LUCES
// =========================
scene.add(new THREE.AmbientLight(0xffffff, 0.65));
const luz = new THREE.DirectionalLight(0xffffff, 1);
luz.position.set(5, 8, 5);
scene.add(luz);

// =========================
// MATERIALES
// =========================
const matPVC = new THREE.MeshStandardMaterial({ color: 0xf2f2e8 });
const matUnicel = new THREE.MeshStandardMaterial({ color: 0xffffff });
const matBandeja = new THREE.MeshStandardMaterial({ color: 0xf0f0f0 });
const matTierra = new THREE.MeshStandardMaterial({ color: 0x4a3624 });
const matPlastico = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
const matVentana = new THREE.MeshStandardMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
const matServo = new THREE.MeshStandardMaterial({ color: 0x14213d });
const matSensorAzul = new THREE.MeshStandardMaterial({ color: 0x008cff });
const matSensorNegro = new THREE.MeshStandardMaterial({ color: 0x111111 });

// =========================
// GRUPOS
// =========================
const invernadero = new THREE.Group();
scene.add(invernadero);
const ventanas = [];
let objetivoVentanas = 0;
let anguloVentanas = 0;

// =========================
// COMUNICACIÓN CON ESP32
// =========================
async function obtenerDatosESP32() {
    try {
        const response = await fetch(`${ESP32_URL}/data`);
        const data = await response.json();
        
        // Actualizar interfaz
        document.getElementById('temp').textContent = data.temp1.toFixed(1);
        document.getElementById('humedad').textContent = data.soil1;
        document.getElementById('modo').textContent = data.ventanaManual ? "Manual" : "Automático";
        document.getElementById('estadoConexion').textContent = "✅ Conectado";
        document.getElementById('estadoConexion').style.color = "#4CAF50";
        
        // Sincronizar ventanas 3D
        if (data.ventanasAbiertas && objetivoVentanas === 0) {
            objetivoVentanas = THREE.MathUtils.degToRad(90);
        } else if (!data.ventanasAbiertas && objetivoVentanas > 0) {
            objetivoVentanas = 0;
        }
        
        console.log('📊 Datos:', data);
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('estadoConexion').textContent = "❌ Desconectado";
        document.getElementById('estadoConexion').style.color = "#F44336";
    }
}

// Funciones de control
window.abrirVentanas = async function() {
    try {
        await fetch(`${ESP32_URL}/abrir`);
        objetivoVentanas = THREE.MathUtils.degToRad(90);
        console.log('✅ Abriendo ventanas');
    } catch (error) {
        console.error('Error:', error);
    }
};

window.cerrarVentanas = async function() {
    try {
        await fetch(`${ESP32_URL}/cerrar`);
        objetivoVentanas = 0;
        console.log('✅ Cerrando ventanas');
    } catch (error) {
        console.error('Error:', error);
    }
};

window.modoAutomatico = async function() {
    try {
        await fetch(`${ESP32_URL}/autoVent`);
        document.getElementById('modo').textContent = "Automático";
        console.log('✅ Modo automático');
    } catch (error) {
        console.error('Error:', error);
    }
};

// Actualizar cada 2 segundos
setInterval(obtenerDatosESP32, 2000);
setTimeout(obtenerDatosESP32, 500);

// =========================
// FUNCIONES 3D (versión simplificada para pruebas)
// =========================
function crearCaja(w, h, d, material, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    invernadero.add(mesh);
    return mesh;
}

function crearTuboEntre(p1, p2, radio = 0.055) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const largo = dir.length();
    const tubo = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, largo, 24), matPVC);
    const centro = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    tubo.position.copy(centro);
    const ejeY = new THREE.Vector3(0, 1, 0);
    tubo.quaternion.setFromUnitVectors(ejeY, dir.clone().normalize());
    invernadero.add(tubo);
}

function crearVentana(nombre, x, y, z, lado) {
    const grupo = new THREE.Group();
    const lamina = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.78, 0.04), matVentana);
    lamina.position.y = -0.39;
    grupo.add(lamina);
    const bisagra = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 16), matPVC);
    bisagra.rotation.z = Math.PI / 2;
    grupo.add(bisagra);
    grupo.position.set(x, y, z);
    grupo.userData.lado = lado;
    invernadero.add(grupo);
    ventanas.push(grupo);
}

// Construcción simplificada
crearCaja(4.8, 0.25, 3.0, matUnicel, 0, -0.15, 0);
crearCaja(3.45, 0.12, 1.95, matTierra, 0, 0.42, 0);

const largo = 4.1, ancho = 2.5, alto = 2.5, techo = 3.25;
const x1 = -largo/2, x2 = largo/2, z1 = -ancho/2, z2 = ancho/2;

// Estructura base
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x2, 0.35, z1));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z2), new THREE.Vector3(x2, 0.35, z2));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x1, 0.35, z2));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z1), new THREE.Vector3(x2, 0.35, z2));

// Postes
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x1, alto, z1));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z1), new THREE.Vector3(x2, alto, z1));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z2), new THREE.Vector3(x1, alto, z2));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z2), new THREE.Vector3(x2, alto, z2));

// Techo
crearTuboEntre(new THREE.Vector3(x1, alto, z1), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x1, alto, z2), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x2, alto, z1), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x2, alto, z2), new THREE.Vector3(0, techo, 0));

// Ventanas
crearVentana("v1", -1.05, 1.82, z2 + 0.12, "frente");
crearVentana("v2", 1.05, 1.82, z2 + 0.12, "frente");
crearVentana("v3", -0.9, 1.82, z1 - 0.12, "atras");
crearVentana("v4", 0.9, 1.82, z1 - 0.12, "atras");

// Cubiertas
crearCaja(4.2, 2.1, 0.04, matPlastico, 0, 1.45, z1 - 0.03);
crearCaja(4.2, 2.1, 0.04, matPlastico, 0, 1.45, z2 + 0.03);

// =========================
// ANIMACIÓN
// =========================
function animar() {
    requestAnimationFrame(animar);
    anguloVentanas += (objetivoVentanas - anguloVentanas) * 0.08;
    ventanas.forEach((ventana) => {
        ventana.rotation.x = ventana.userData.lado === "frente" ? -anguloVentanas : anguloVentanas;
    });
    controls.update();
    renderer.render(scene, camera);
}
animar();

window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

console.log('🎮 Invernadero 3D cargado - Conectando a:', ESP32_URL);
