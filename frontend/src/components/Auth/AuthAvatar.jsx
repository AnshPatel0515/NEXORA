import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

function AIHead() {
    const head = useRef();
    const eyes = useRef();

    useFrame((state) => {
        const t = state.clock.elapsedTime;

        if (head.current) {
            head.current.position.y = Math.sin(t * 0.8) * 0.08;
            head.current.rotation.y =
                THREE.MathUtils.lerp(
                    head.current.rotation.y,
                    state.pointer.x * 0.2,
                    0.04
                );

            head.current.rotation.x =
                THREE.MathUtils.lerp(
                    head.current.rotation.x,
                    -state.pointer.y * 0.12,
                    0.04
                );
        }

        if (eyes.current) {
            eyes.current.material.emissiveIntensity =
                2 + Math.sin(t * 2) * 0.7;
        }
    });

    return (
        <group ref={head}>

            {/* HEAD */}
            <mesh position={[0, 0.2, 0]}>
                <sphereGeometry args={[1, 64, 64]} />
                <meshPhysicalMaterial
                    color="#263c70"
                    metalness={0.85}
                    roughness={0.22}
                    clearcoat={1}
                    emissive="#101d55"
                    emissiveIntensity={0.5}
                />
            </mesh>

            {/* FACE */}
            <mesh position={[0, -0.15, 0.78]} scale={[0.75, 0.85, 0.3]}>
                <sphereGeometry args={[1, 48, 48]} />
                <meshPhysicalMaterial
                    color="#4266a5"
                    metalness={0.75}
                    roughness={0.3}
                    emissive="#182c65"
                    emissiveIntensity={0.5}
                />
            </mesh>

            {/* LEFT EYE */}
            <mesh position={[-0.34, 0.25, 1.02]}>
                <sphereGeometry args={[0.12, 32, 32]} />
                <meshStandardMaterial
                    color="#8deaff"
                    emissive="#00bfff"
                    emissiveIntensity={3}
                />
            </mesh>

            {/* RIGHT EYE */}
            <mesh position={[0.34, 0.25, 1.02]}>
                <sphereGeometry args={[0.12, 32, 32]} />
                <meshStandardMaterial
                    color="#8deaff"
                    emissive="#00bfff"
                    emissiveIntensity={3}
                />
            </mesh>

            {/* EYE GLOW */}
            <mesh ref={eyes} position={[0, 0.25, 1.04]}>
                <sphereGeometry args={[0.01, 8, 8]} />
                <meshBasicMaterial
                    color="#00d9ff"
                    toneMapped={false}
                />
            </mesh>

            {/* NOSE */}
            <mesh position={[0, -0.05, 1.04]} scale={[0.12, 0.3, 0.13]}>
                <coneGeometry args={[1, 1.5, 4]} />
                <meshStandardMaterial
                    color="#7399d4"
                    metalness={0.8}
                    roughness={0.3}
                />
            </mesh>

            {/* MOUTH */}
            <mesh position={[0, -0.48, 1.02]} scale={[0.25, 0.025, 0.04]}>
                <sphereGeometry args={[1, 32, 32]} />
                <meshStandardMaterial
                    color="#00c8ff"
                    emissive="#0077ff"
                    emissiveIntensity={2}
                />
            </mesh>

        </group>
    );
}

function HolographicRings() {
    const ring = useRef();

    useFrame((state) => {
        if (ring.current) {
            ring.current.rotation.z = state.clock.elapsedTime * 0.25;
        }
    });

    return (
        <group ref={ring}>

            <mesh rotation={[1.2, 0.3, 0]}>
                <torusGeometry args={[1.45, 0.012, 12, 100]} />
                <meshBasicMaterial color="#00c8ff" />
            </mesh>

            <mesh rotation={[1.4, 0, 1]}>
                <torusGeometry args={[1.6, 0.008, 12, 100]} />
                <meshBasicMaterial color="#8b5cff" />
            </mesh>

        </group>
    );
}

export default function AuthAvatar() {

    return (
        <div className="auth-avatar-container">

            <Canvas
                camera={{ position: [0, 0, 4.5], fov: 40 }}
                dpr={[1, 1.5]}
                gl={{ alpha: true, antialias: true }}
            >

                <ambientLight intensity={1.5} />

                <pointLight
                    position={[3, 3, 4]}
                    intensity={35}
                    color="#367bff"
                />

                <pointLight
                    position={[-3, 1, 3]}
                    intensity={25}
                    color="#a855ff"
                />

                <AIHead />

                <HolographicRings />

            </Canvas>

        </div>
    );
}