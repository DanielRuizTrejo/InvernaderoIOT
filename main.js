import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.getElementById("canvas3d");

// =========================
// ESCENA
// =========================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202020);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.set(5, 4, 7);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});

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
const matPlastico = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.25,
  side: THREE.DoubleSide
});
const matVentana = new THREE.MeshStandardMaterial({
  color: 0xdff8ff,
  transparent: true,
  opacity: 0.45,
  side: THREE.DoubleSide
});
const matServo = new THREE.MeshStandardMaterial({ color: 0x14213d });
const matSensorAzul = new THREE.MeshStandardMaterial({ color: 0x008cff });
const matSensorNegro = new THREE.MeshStandardMaterial({ color: 0x111111 });
const matLluvia = new THREE.MeshStandardMaterial({ color: 0xc97b63 });
const matCableRojo = new THREE.MeshStandardMaterial({ color: 0xff2020 });

// =========================
// GRUPOS
// =========================
const invernadero = new THREE.Group();
scene.add(invernadero);

const ventanas = [];
let objetivoVentanas = 0;
let anguloVentanas = 0;

// =========================
// 🌐 COMUNICACIÓN CON ESP32 (CORREGIDO)
// =========================

// 👇 ESTA ES TU URL DE NGROK - ¡NO LA CAMBIES!
const ESP32_URL = "https://courier-lemon-tamale.ngrok-free.dev";

// Variable para controlar el estado de las ventanas
let ventanasAbiertas = false;

// Función para obtener datos del ESP32
async function obtenerDatosESP32() {
    try {
        console.log('📡 Conectando a:', ESP32_URL);
        const response = await fetch(`${ESP32_URL}/data`);
        
        if (!response.ok) throw new Error('Error HTTP: ' + response.status);
        
        const data = await response.json();
        
        // Actualizar interfaz HTML
        if (document.getElementById('temp')) {
            document.getElementById('temp').textContent = data.temp1 ? data.temp1.toFixed(1) : '--';
        }
        if (document.getElementById('humedad')) {
            document.getElementById('humedad').textContent = data.soil1 || '--';
        }
        if (document.getElementById('modo')) {
            document.getElementById('modo').textContent = data.ventanaManual ? "Manual" : "Automático";
        }
        
        // Actualizar estado de conexión
        if (document.getElementById('estadoConexion')) {
            document.getElementById('estadoConexion').textContent = '✅ Conectado';
            document.getElementById('estadoConexion').style.color = '#4CAF50';
        }
        
        // Actualizar más elementos si existen
        if (document.getElementById('temp1')) {
            document.getElementById('temp1').textContent = data.temp1 ? data.temp1.toFixed(1) : '--';
            document.getElementById('hum1').textContent = data.hum1 ? data.hum1.toFixed(1) : '--';
            document.getElementById('soil1').textContent = data.soil1 || '--';
            document.getElementById('soil2').textContent = data.soil2 || '--';
            document.getElementById('soil3').textContent = data.soil3 || '--';
            document.getElementById('mq5').textContent = data.mq5 || '--';
        }
        
        // Sincronizar ventanas 3D con el ESP32
        if (data.ventanasAbiertas && !ventanasAbiertas) {
            objetivoVentanas = THREE.MathUtils.degToRad(90);
            ventanasAbiertas = true;
        } else if (!data.ventanasAbiertas && ventanasAbiertas) {
            objetivoVentanas = 0;
            ventanasAbiertas = false;
        }
        
        console.log('📊 Datos recibidos:', data);
        
    } catch (error) {
        console.error('❌ Error conectando con ESP32:', error);
        if (document.getElementById('estadoConexion')) {
            document.getElementById('estadoConexion').textContent = '❌ Desconectado';
            document.getElementById('estadoConexion').style.color = '#F44336';
        }
        if (document.getElementById('temp')) {
            document.getElementById('temp').textContent = '--';
            document.getElementById('humedad').textContent = '--';
        }
    }
}

// Función para abrir ventanas
window.abrirVentanas = async function() {
    try {
        const response = await fetch(`${ESP32_URL}/abrir`);
        if (response.ok) {
            objetivoVentanas = THREE.MathUtils.degToRad(90);
            ventanasAbiertas = true;
            console.log('✅ Ventanas abiertas');
            if (document.getElementById('modo')) {
                document.getElementById('modo').textContent = "Manual";
            }
        }
    } catch (error) {
        console.error('❌ Error al abrir ventanas:', error);
        // Fallback: solo animación visual
        objetivoVentanas = THREE.MathUtils.degToRad(90);
    }
};

// Función para cerrar ventanas
window.cerrarVentanas = async function() {
    try {
        const response = await fetch(`${ESP32_URL}/cerrar`);
        if (response.ok) {
            objetivoVentanas = 0;
            ventanasAbiertas = false;
            console.log('✅ Ventanas cerradas');
            if (document.getElementById('modo')) {
                document.getElementById('modo').textContent = "Manual";
            }
        }
    } catch (error) {
        console.error('❌ Error al cerrar ventanas:', error);
        // Fallback: solo animación visual
        objetivoVentanas = 0;
    }
};

// Función para modo automático
window.modoAutomatico = async function() {
    try {
        const response = await fetch(`${ESP32_URL}/autoVent`);
        if (response.ok) {
            console.log('✅ Modo automático activado');
            if (document.getElementById('modo')) {
                document.getElementById('modo').textContent = "Automático";
            }
            // Opcional: mostrar un mensaje al usuario
            alert('Modo automático activado');
        }
    } catch (error) {
        console.error('❌ Error al cambiar a modo automático:', error);
        alert('Error al activar modo automático');
    }
};

// Actualizar datos cada 3 segundos
setInterval(obtenerDatosESP32, 3000);

// Cargar datos al inicio
setTimeout(() => {
    obtenerDatosESP32();
}, 500);

// =========================
// FUNCIONES 3D
// =========================
function crearCaja(w, h, d, material, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  invernadero.add(mesh);
  return mesh;
}

function crearTuboEntre(p1, p2, radio = 0.055) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const largo = dir.length();

  const geo = new THREE.CylinderGeometry(radio, radio, largo, 24);
  const tubo = new THREE.Mesh(geo, matPVC);

  const centro = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  tubo.position.copy(centro);

  const ejeY = new THREE.Vector3(0, 1, 0);
  tubo.quaternion.setFromUnitVectors(ejeY, dir.clone().normalize());

  invernadero.add(tubo);
  return tubo;
}

function crearServo(x, y, z, rotY = 0) {
  const servo = new THREE.Group();

  const cuerpo = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.28, 0.12),
    matServo
  );
  servo.add(cuerpo);

  const eje = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  eje.rotation.x = Math.PI / 2;
  eje.position.z = 0.08;
  servo.add(eje);

  servo.position.set(x, y, z);
  servo.rotation.y = rotY;
  invernadero.add(servo);

  return servo;
}

function crearVentana(nombre, x, y, z, lado) {
  const grupo = new THREE.Group();

  const lamina = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.78, 0.04),
    matVentana
  );

  lamina.position.y = -0.39;
  grupo.add(lamina);

  const bisagra = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.6, 16),
    matPVC
  );
  bisagra.rotation.z = Math.PI / 2;
  grupo.add(bisagra);

  grupo.position.set(x, y, z);
  grupo.userData.lado = lado;
  grupo.userData.nombre = nombre;

  invernadero.add(grupo);
  ventanas.push(grupo);

  return grupo;
}

function crearDHT(x, y, z) {
  const sensor = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.22, 0.06),
    matSensorAzul
  );
  sensor.position.set(x, y, z);
  invernadero.add(sensor);
}

function crearSensorSuelo(x, y, z) {
  const grupo = new THREE.Group();

  const placa = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.06, 0.16),
    matSensorNegro
  );
  grupo.add(placa);

  const punta1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.03, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xc0c0c0 })
  );
  punta1.position.x = -0.07;
  punta1.position.z = 0.32;
  grupo.add(punta1);

  const punta2 = punta1.clone();
  punta2.position.x = 0.07;
  grupo.add(punta2);

  grupo.position.set(x, y, z);
  grupo.rotation.x = -0.15;
  grupo.rotation.z = 0.1;
  invernadero.add(grupo);
}

function crearPuertaHuecaFrontal() {
  const puerta = new THREE.Group();

  const anchoPuerta = 0.75;
  const altoPuerta = 1.25;
  const grosor = 0.045;

  const marcoInferior = new THREE.Mesh(
    new THREE.BoxGeometry(anchoPuerta, grosor, grosor),
    matPVC
  );
  marcoInferior.position.set(0, 0, 0);
  puerta.add(marcoInferior);

  const marcoSuperior = new THREE.Mesh(
    new THREE.BoxGeometry(anchoPuerta, grosor, grosor),
    matPVC
  );
  marcoSuperior.position.set(0, altoPuerta, 0);
  puerta.add(marcoSuperior);

  const marcoIzquierdo = new THREE.Mesh(
    new THREE.BoxGeometry(grosor, altoPuerta, grosor),
    matPVC
  );
  marcoIzquierdo.position.set(-anchoPuerta / 2, altoPuerta / 2, 0);
  puerta.add(marcoIzquierdo);

  const marcoDerecho = new THREE.Mesh(
    new THREE.BoxGeometry(grosor, altoPuerta, grosor),
    matPVC
  );
  marcoDerecho.position.set(anchoPuerta / 2, altoPuerta / 2, 0);
  puerta.add(marcoDerecho);

  const x1 = -4.1 / 2;
  puerta.position.set(x1 - 0.12, 0.38, 0);
  puerta.rotation.y = Math.PI / 2;

  invernadero.add(puerta);
}

// =========================
// CONSTRUCCIÓN DEL INVERNADERO
// =========================

// Base de unicel
crearCaja(4.8, 0.25, 3.0, matUnicel, 0, -0.15, 0);
crearCaja(4.05, 0.32, 2.45, matUnicel, 0, 0.08, 0);
crearCaja(3.75, 0.16, 2.25, matBandeja, 0, 0.28, 0);
crearCaja(3.45, 0.12, 1.95, matTierra, 0, 0.42, 0);

// Estructura PVC
const largo = 4.1;
const ancho = 2.5;
const alto = 2.5;
const techo = 3.25;

const x1 = -largo / 2;
const x2 = largo / 2;
const z1 = -ancho / 2;
const z2 = ancho / 2;

// Base
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x2, 0.35, z1));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z2), new THREE.Vector3(x2, 0.35, z2));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x1, 0.35, z2));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z1), new THREE.Vector3(x2, 0.35, z2));

// Postes
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x1, alto, z1));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z1), new THREE.Vector3(x2, alto, z1));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z2), new THREE.Vector3(x1, alto, z2));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z2), new THREE.Vector3(x2, alto, z2));

// Parte superior
crearTuboEntre(new THREE.Vector3(x1, alto, z1), new THREE.Vector3(x2, alto, z1));
crearTuboEntre(new THREE.Vector3(x1, alto, z2), new THREE.Vector3(x2, alto, z2));
crearTuboEntre(new THREE.Vector3(x1, alto, z1), new THREE.Vector3(x1, alto, z2));
crearTuboEntre(new THREE.Vector3(x2, alto, z1), new THREE.Vector3(x2, alto, z2));

// Techo
crearTuboEntre(new THREE.Vector3(x1, alto, z1), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x1, alto, z2), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x2, alto, z1), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x2, alto, z2), new THREE.Vector3(0, techo, 0));

// Postes centrales
crearTuboEntre(new THREE.Vector3(0, 0.35, z2), new THREE.Vector3(0, alto, z2));
crearTuboEntre(new THREE.Vector3(0, 0.35, z1), new THREE.Vector3(0, alto, z1));
crearTuboEntre(new THREE.Vector3(0, alto, z2), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(0, alto, z1), new THREE.Vector3(0, techo, 0));

// Cubierta transparente
crearCaja(4.2, 2.1, 0.04, matPlastico, 0, 1.45, z1 - 0.03);
crearCaja(4.2, 2.1, 0.04, matPlastico, 0, 1.45, z2 + 0.03);
crearCaja(0.04, 2.1, 2.5, matPlastico, x1 - 0.03, 1.45, 0);
crearCaja(0.04, 2.1, 2.5, matPlastico, x2 + 0.03, 1.45, 0);

// Ventanas
crearVentana("ventana1", -1.05, 1.82, z2 + 0.12, "frente");
crearVentana("ventana2", 1.05, 1.82, z2 + 0.12, "frente");
crearVentana("ventana3", -0.9, 1.82, z1 - 0.12, "atras");
crearVentana("ventana4", 0.9, 1.82, z1 - 0.12, "atras");

// Puerta
crearPuertaHuecaFrontal();

// Servos
crearServo(-0.9, 1.88, z2 + 0.16, 0);
crearServo(0.9, 1.88, z2 + 0.16, 0);
crearServo(-0.9, 1.88, z1 - 0.16, Math.PI);
crearServo(0.9, 1.88, z1 - 0.16, Math.PI);

// Sensores
crearDHT(-1.8, 1.1, z2 + 0.08);
crearDHT(1.8, 1.1, z2 + 0.08);
crearDHT(-1.8, 1.1, z1 - 0.08);
crearSensorSuelo(-0.9, 0.45, 0.2);
crearSensorSuelo(0.1, 0.45, -0.1);
crearSensorSuelo(0.9, 0.45, 0.25);

// =========================
// ANIMACIÓN
// =========================
function animar() {
  requestAnimationFrame(animar);

  anguloVentanas += (objetivoVentanas - anguloVentanas) * 0.08;

  ventanas.forEach((ventana) => {
    if (ventana.userData.lado === "frente") {
      ventana.rotation.x = -anguloVentanas;
    } else {
      ventana.rotation.x = anguloVentanas;
    }
  });

  controls.update();
  renderer.render(scene, camera);
}

animar();

// =========================
// RESPONSIVE
// =========================
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Mostrar instrucciones en consola
console.log('🎮 Invernadero 3D cargado');
console.log('📡 Conectando al ESP32 en:', ESP32_URL);