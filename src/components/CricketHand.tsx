import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface CricketHandProps {
  value: number | null;
  side: 'player' | 'computer';
  isActive?: boolean;
}

export default function CricketHand({ value, side, isActive = false }: CricketHandProps) {
  const webViewRef = useRef<WebView>(null);
  const isPlayer = side === 'player';

  // Send value and active status updates to the WebView as soon as props change
  useEffect(() => {
    if (webViewRef.current) {
      const data = {
        value,
        isActive
      };
      webViewRef.current.postMessage(JSON.stringify(data));
    }
  }, [value, isActive]);

  // Premium Rigged Organic 3D Hand HTML/WebGL Three.js canvas source
  const htmlSource = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <style>
          body {
            margin: 0;
            padding: 0;
            background-color: transparent;
            overflow: hidden;
            width: 100vw;
            height: 100vh;
          }
          #canvas {
            width: 100%;
            height: 100%;
            display: block;
            background-color: transparent;
          }
        </style>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
      </head>
      <body>
        <div id="canvas"></div>
        <script>
          // --- WebGL Setup with Transparency ---
          const container = document.getElementById('canvas');
          const width = container.clientWidth;
          const height = container.clientHeight;

          const scene = new THREE.Scene();
          // No background color set to allow absolute canvas transparency

          const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
          camera.position.set(0, 0, 7.8);

          const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
          renderer.setSize(width, height);
          renderer.setPixelRatio(window.devicePixelRatio);
          renderer.shadowMap.enabled = true;
          renderer.setClearColor(0x000000, 0); // fully transparent WebGL container
          container.appendChild(renderer.domElement);

          // --- High-Fidelity Studio Lighting for Organic Skin ---
          const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
          scene.add(ambientLight);

          // Warm Key Light (representing stadium spotlights)
          const keyLight = new THREE.DirectionalLight(0xffedd5, 1.35);
          keyLight.position.set(4, 7, 5);
          keyLight.castShadow = true;
          scene.add(keyLight);

          // Neon Cyan Fill Light (adds athletic premium tint from left)
          const cyanLight = new THREE.SpotLight(0x00D1FF, 2.0, 30, Math.PI / 4, 0.5);
          cyanLight.position.set(-6, 5, 5);
          cyanLight.castShadow = true;
          scene.add(cyanLight);

          // Neon Gold Rim Light (adds visual contrast from right)
          const goldLight = new THREE.SpotLight(0xF59E0B, 2.0, 30, Math.PI / 4, 0.5);
          goldLight.position.set(6, 5, 5);
          goldLight.castShadow = true;
          scene.add(goldLight);

          // Soft Cool Backlight for highlighting muscle structures
          const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
          rimLight.position.set(-4, 1, -4);
          scene.add(rimLight);

          // --- Procedural Organic 3D Hand Mesh Assembly ---
          const handGroup = new THREE.Group();
          scene.add(handGroup);

          const isPlayer = ${isPlayer};
          // Healthy human fleshy color tones
          const skinColor = isPlayer ? 0xeac0a8 : 0xecbfa7;
          const glowColor = isPlayer ? 0x00D1FF : 0xF59E0B;

          // Realistic skin standard material with subsurface blood-flow/flesh translucency glow
          const skinMaterial = new THREE.MeshStandardMaterial({
            color: skinColor,
            roughness: 0.48,
            metalness: 0.02,
            emissive: 0x3d170f, // biological subsurface light scattering tint
            emissiveIntensity: 0.14,
            flatShading: false
          });

          const wristbandMaterial = new THREE.MeshStandardMaterial({
            color: 0x18181b, // athletic charcoal fabric
            roughness: 0.75,
            metalness: 0.1
          });

          const neonMaterial = new THREE.MeshStandardMaterial({
            color: glowColor,
            emissive: glowColor,
            emissiveIntensity: 1.2
          });

          // Wrist / Forearm Assembly
          const wristGroup = new THREE.Group();
          wristGroup.position.y = -0.4; // centered vertically for closer camera
          handGroup.add(wristGroup);

          // Tapered organic forearm geometry
          const forearmGeo = new THREE.CylinderGeometry(0.72, 0.95, 2.0, 24);
          const forearmMesh = new THREE.Mesh(forearmGeo, skinMaterial);
          forearmMesh.position.y = -1.0;
          forearmMesh.castShadow = true;
          wristGroup.add(forearmMesh);

          // Smooth wrist joint ball to bridge forearm and palm seamlessly
          const wristJointGeo = new THREE.SphereGeometry(0.73, 24, 24);
          const wristJoint = new THREE.Mesh(wristJointGeo, skinMaterial);
          wristJoint.position.y = 0.0;
          wristGroup.add(wristJoint);

          // Athletic Neon Wristband
          const bandGeo = new THREE.CylinderGeometry(0.82, 0.82, 0.35, 24);
          const bandMesh = new THREE.Mesh(bandGeo, wristbandMaterial);
          bandMesh.position.y = -0.7;
          wristGroup.add(bandMesh);

          const neonStripGeo = new THREE.CylinderGeometry(0.84, 0.84, 0.08, 24);
          const neonStrip = new THREE.Mesh(neonStripGeo, neonMaterial);
          neonStrip.position.y = -0.7;
          wristGroup.add(neonStrip);

          // Organic Fleshy Palm (composed of flattened main palm sphere and muscle pads)
          const palmGeo = new THREE.SphereGeometry(1.0, 32, 32);
          const palmMesh = new THREE.Mesh(palmGeo, skinMaterial);
          palmMesh.scale.set(1.1, 1.25, 0.45); // Flat fleshy organic proportions
          palmMesh.position.set(0, 1.1, 0);
          palmMesh.castShadow = true;
          wristGroup.add(palmMesh);

          // Thenar Eminence (Fleshy Thumb Base Pad)
          const thenarGeo = new THREE.SphereGeometry(0.55, 24, 24);
          const thenarMesh = new THREE.Mesh(thenarGeo, skinMaterial);
          thenarMesh.scale.set(1.1, 1.0, 1.35);
          thenarMesh.position.set(isPlayer ? -0.52 : 0.52, 0.72, 0.22);
          thenarMesh.castShadow = true;
          wristGroup.add(thenarMesh);

          // Hypothenar Eminence (Fleshy Pinky Base Pad)
          const hypothenarGeo = new THREE.SphereGeometry(0.48, 24, 24);
          const hypothenarMesh = new THREE.Mesh(hypothenarGeo, skinMaterial);
          hypothenarMesh.scale.set(1.0, 1.0, 1.15);
          hypothenarMesh.position.set(isPlayer ? 0.48 : -0.48, 0.62, 0.15);
          hypothenarMesh.castShadow = true;
          wristGroup.add(hypothenarMesh);

          // --- Hierarchical Finger Rigging & Organic Construction ---
          const fingers = {};

          const createFinger = (name, xOffset, yOffset, lengthFactor, thicknessFactor = 1.0) => {
            const fingerGroup = new THREE.Group();
            fingerGroup.position.set(xOffset, yOffset, 0);
            wristGroup.add(fingerGroup);

            // Knuckle Joint (Sphere)
            const knuckleRadius = 0.23 * thicknessFactor;
            const knuckleGeo = new THREE.SphereGeometry(knuckleRadius, 16, 16);
            const knuckle = new THREE.Mesh(knuckleGeo, skinMaterial);
            fingerGroup.add(knuckle);

            // Segment 1 (Proximal Phalanx - organically tapered cylinder)
            const segment1Length = 0.85 * lengthFactor;
            const seg1Geo = new THREE.CylinderGeometry(knuckleRadius * 0.9, knuckleRadius * 1.02, segment1Length, 16);
            seg1Geo.translate(0, segment1Length / 2, 0); // Align coordinate base to origin knuckle
            const seg1 = new THREE.Mesh(seg1Geo, skinMaterial);
            seg1.castShadow = true;
            fingerGroup.add(seg1);

            // Joint 2 (Middle Joint)
            const joint2Group = new THREE.Group();
            joint2Group.position.y = segment1Length;
            fingerGroup.add(joint2Group);

            const midRadius = knuckleRadius * 0.88;
            const midKnuckleGeo = new THREE.SphereGeometry(midRadius, 16, 16);
            const midKnuckle = new THREE.Mesh(midKnuckleGeo, skinMaterial);
            joint2Group.add(midKnuckle);

            // Segment 2 (Middle Phalanx - tapered cylinder)
            const segment2Length = 0.62 * lengthFactor;
            const seg2Geo = new THREE.CylinderGeometry(midRadius * 0.84, midRadius * 1.0, segment2Length, 16);
            seg2Geo.translate(0, segment2Length / 2, 0);
            const seg2 = new THREE.Mesh(seg2Geo, skinMaterial);
            seg2.castShadow = true;
            joint2Group.add(seg2);

            // Joint 3 (Distal Joint)
            const joint3Group = new THREE.Group();
            joint3Group.position.y = segment2Length;
            joint2Group.add(joint3Group);

            const tipRadius = midRadius * 0.82;
            const tipKnuckleGeo = new THREE.SphereGeometry(tipRadius, 16, 16);
            const tipKnuckle = new THREE.Mesh(tipKnuckleGeo, skinMaterial);
            joint3Group.add(tipKnuckle);

            // Segment 3 (Distal Tip - tapered cylinder)
            const segment3Length = 0.48 * lengthFactor;
            const seg3Geo = new THREE.CylinderGeometry(tipRadius * 0.78, tipRadius * 1.0, segment3Length, 16);
            seg3Geo.translate(0, segment3Length / 2, 0);
            const seg3 = new THREE.Mesh(seg3Geo, skinMaterial);
            seg3.castShadow = true;
            joint3Group.add(seg3);

            // Finger cap (rounded fingertip sphere)
            const tipCapGeo = new THREE.SphereGeometry(tipRadius * 0.8, 16, 16);
            const tipCap = new THREE.Mesh(tipCapGeo, skinMaterial);
            tipCap.position.y = segment3Length;
            joint3Group.add(tipCap);

            // Curved Translucent Fingernail
            const nailLength = 0.22 * lengthFactor;
            const nailWidth = tipRadius * 1.2;
            const nailGeo = new THREE.BoxGeometry(nailWidth, nailLength, 0.03);
            const nailMaterial = new THREE.MeshStandardMaterial({
              color: 0xffe6e6, // Soft translucent pink
              roughness: 0.22,
              metalness: 0.05,
              transparent: true,
              opacity: 0.85
            });
            const nail = new THREE.Mesh(nailGeo, nailMaterial);
            nail.position.set(0, segment3Length - (nailLength / 2), tipRadius * 0.8);
            joint3Group.add(nail);

            // Register bones for animation mapping
            fingers[name] = {
              joint1: fingerGroup,
              joint2: joint2Group,
              joint3: joint3Group,
              targetRot1: 0,
              targetRot2: 0,
              targetRot3: 0
            };
          };

          // Build all 5 human fingers at horizontal palm offsets
          // Thumb: thicker and slightly out-angled
          createFinger('thumb', isPlayer ? -0.8 : 0.8, 1.25, 0.85, 1.2);
          fingers['thumb'].joint1.rotation.z = isPlayer ? -0.55 : 0.55;
          fingers['thumb'].joint1.rotation.y = isPlayer ? -0.3 : 0.3;

          createFinger('index', isPlayer ? -0.52 : 0.52, 2.15, 1.15, 0.98);
          createFinger('middle', isPlayer ? -0.15 : 0.15, 2.2, 1.3, 1.02);
          createFinger('ring', isPlayer ? 0.22 : -0.22, 2.15, 1.2, 0.98);
          createFinger('pinky', isPlayer ? 0.58 : -0.58, 2.05, 0.95, 0.88);

          // Mirror and align hand groups horizontally opposite to face each other
          if (isPlayer) {
            handGroup.rotation.set(0.1, -0.4, -Math.PI / 2); // player fingers point right (inwards)
            handGroup.position.set(-1.8, 0, 0); // adjusted closer position
          } else {
            handGroup.rotation.set(0.1, 0.4, Math.PI / 2); // computer fingers point left (inwards)
            handGroup.position.set(1.8, 0, 0); // adjusted closer position
          }

          // --- Gesture Solver State Machine ---
          const setGesture = (rawVal) => {
            const value = (rawVal === null || rawVal === undefined || rawVal === 'null') ? null : Number(rawVal);
            const isFingerExtended = (name) => {
              if (value === null) {
                // Closed fist ready stance: all fingers curled tight!
                return false;
              }

              switch (name) {
                case 'index': return value >= 1 && value <= 5;
                case 'middle': return value >= 2 && value <= 5;
                case 'ring': return value >= 3 && value <= 5;
                case 'pinky': return value >= 4 && value <= 5;
                case 'thumb': return value === 5 || value === 6;
                default: return false;
              }
            };

            // Calculate joint angles for gesture target rotations
            for (const name of Object.keys(fingers)) {
              const extended = isFingerExtended(name);
              
              if (value === null) {
                // Curled tight closed fist for idle/breathing state
                if (name === 'thumb') {
                  fingers[name].targetRot1 = isPlayer ? 1.05 : -1.05;
                  fingers[name].targetRot2 = 0.85;
                  fingers[name].targetRot3 = 0.35;
                } else {
                  fingers[name].targetRot1 = 1.48;
                  fingers[name].targetRot2 = 1.38;
                  fingers[name].targetRot3 = 1.12;
                }
                continue;
              }

              if (value === 6) {
                // Curled tight closed fist for digit 6
                if (name === 'thumb') {
                  fingers[name].targetRot1 = isPlayer ? 1.25 : -1.25;
                  fingers[name].targetRot2 = 1.05;
                  fingers[name].targetRot3 = 0.55;
                } else {
                  fingers[name].targetRot1 = 1.62;
                  fingers[name].targetRot2 = 1.52;
                  fingers[name].targetRot3 = 1.35;
                }
                continue;
              }

              if (name === 'thumb') {
                if (extended) {
                  // Thumb pointing outward
                  fingers[name].targetRot1 = isPlayer ? -0.32 : 0.32;
                  fingers[name].targetRot2 = 0.05;
                  fingers[name].targetRot3 = 0.02;
                } else {
                  // Thumb folded tight across the palm
                  fingers[name].targetRot1 = isPlayer ? 1.05 : -1.05;
                  fingers[name].targetRot2 = 0.85;
                  fingers[name].targetRot3 = 0.35;
                }
              } else {
                if (extended) {
                  // Fully extended straight fingers
                  fingers[name].targetRot1 = 0.0;
                  fingers[name].targetRot2 = 0.0;
                  fingers[name].targetRot3 = 0.0;
                } else {
                  // Standard human hand curled fist joints
                  fingers[name].targetRot1 = 1.48;
                  fingers[name].targetRot2 = 1.38;
                  fingers[name].targetRot3 = 1.12;
                }
              }
            }
          };

          // Initialize with idle breathing pose
          setGesture(null);

          // --- Throw Kinetics Wrist Flick & Shaking Animation ---
          let throwTimer = 0;
          let isThrowing = false;

          const triggerThrow = () => {
            isThrowing = true;
            throwTimer = 0;
          };

          // --- Cross-Platform Message Handler (Supports Android document & iOS window event hooks) ---
          const handleIncomingMessage = (event) => {
            try {
              const data = JSON.parse(event.data);
              setGesture(data.value);
              
              if (data.value !== null) {
                triggerThrow();
              }
            } catch (e) {
              console.warn("Parse error:", e);
            }
          };

          window.addEventListener('message', handleIncomingMessage);
          document.addEventListener('message', handleIncomingMessage);

          // --- WebGL Animation Render Loop ---
          const clock = new THREE.Clock();

          const animate = () => {
            requestAnimationFrame(animate);

            const delta = clock.getDelta();
            const time = clock.getElapsedTime();

            // 1. Interpolate finger bone rotations smoothly (lerp) for organic flexibility
            for (const name of Object.keys(fingers)) {
              const f = fingers[name];
              f.joint1.rotation.x += (f.targetRot1 - f.joint1.rotation.x) * 0.15;
              f.joint2.rotation.x += (f.targetRot2 - f.joint2.rotation.x) * 0.15;
              f.joint3.rotation.x += (f.targetRot3 - f.joint3.rotation.x) * 0.15;
            }

            // 2. Physics-Based Throw Wrist-Flick Action
            if (isThrowing) {
              throwTimer += delta * 4.8; // Throw Speed coefficient
              if (throwTimer >= Math.PI) {
                isThrowing = false;
                throwTimer = 0;
                // Return to pure idle centered at Y = -0.4
                wristGroup.position.set(0, -0.4, 0);
                wristGroup.rotation.set(0, 0, 0);
              } else {
                // Wind-up and release curve
                const angle = throwTimer;
                const amp = Math.sin(angle); // rising and falling sweep amplitude
                
                // Sweep hand forward (negative Z moves away from camera perspective) and down (negative Y)
                wristGroup.position.z = -amp * 1.6;
                wristGroup.position.y = -0.4 - Math.sin(angle * 2.0) * 0.35;
                
                // Tilt wrist forward (pitch rotation around X) and add a tiny side-to-side twist
                wristGroup.rotation.x = amp * 0.5; // Realistic downward wrist flick
                wristGroup.rotation.y = Math.sin(angle * 2.0) * 0.1 * (isPlayer ? 1 : -1);
              }
            } else {
              // Gentle three-dimensional organic idle breathing sway centered at Y = -0.4
              const breathingY = -0.4 + Math.sin(time * 1.6) * 0.04;
              const breathingZ = Math.cos(time * 1.2) * 0.04;
              const breathingRotZ = Math.sin(time * 1.0) * 0.015;

              wristGroup.position.y = breathingY;
              wristGroup.position.z = breathingZ;
              wristGroup.rotation.z = breathingRotZ;
            }

            renderer.render(scene, camera);
          };

          animate();

          // Handle viewport resizing
          window.addEventListener('resize', () => {
            const w = container.clientWidth;
            const h = container.clientHeight;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          });
        </script>
      </body>
    </html>
  `;

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: htmlSource }}
        style={styles.webView}
        scrollEnabled={false}
        overScrollMode="never"
        onMessage={() => {}} // establishes postMessage bridge on Android
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 180,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

