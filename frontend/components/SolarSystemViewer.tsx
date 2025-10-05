"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function SolarSystemViewer() {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const container = mountRef.current;
        if (!container) return;

        container.style.position = "relative";
        container.style.touchAction = "none";
        container.style.userSelect = "none";
        (container.style as any).webkitUserSelect = "none";
        container.style.overflow = "hidden";

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x000000);

        const camera = new THREE.PerspectiveCamera(
            45,
            container.clientWidth / container.clientHeight,
            0.01, // near plane
            5000   // far plane
        );

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(window.devicePixelRatio || 1);
        renderer.setSize(container.clientWidth, container.clientHeight, false);

        const canvas = renderer.domElement;
        canvas.style.position = "absolute";
        canvas.style.top = "0";
        canvas.style.left = "0";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.touchAction = "none";
        canvas.style.userSelect = "none";
        (canvas.style as any).webkitUserSelect = "none";
        canvas.style.cursor = "grab";
        canvas.style.display = "block";

        container.appendChild(canvas);

        // ---------- Scene objects ----------
        const starsGeometry = new THREE.BufferGeometry();
        const starVertices: number[] = [];
        for (let i = 0; i < 3000; i++) {
            const x = (Math.random() - 0.5) * 800;
            const y = (Math.random() - 0.5) * 800;
            const z = (Math.random() - 0.5) * 800;
            starVertices.push(x, y, z);
        }
        starsGeometry.setAttribute(
            "position",
            new THREE.Float32BufferAttribute(starVertices, 3)
        );
        const stars = new THREE.Points(
            starsGeometry,
            new THREE.PointsMaterial({ size: 0.5 })
        );
        scene.add(stars);

        const ambientLight = new THREE.AmbientLight(0x404040, 1.5);
        scene.add(ambientLight);
        const sunLight = new THREE.PointLight(0xffffff, 1, 500);
        scene.add(sunLight);

        const sunGeo = new THREE.SphereGeometry(3, 32, 32);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xffd700 });
        const sun = new THREE.Mesh(sunGeo, sunMat);
        scene.add(sun);

        const glowGeo = new THREE.SphereGeometry(5, 32, 32);
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0xffd700,
            transparent: true,
            opacity: 0.2,
        });
        const sunGlow = new THREE.Mesh(glowGeo, glowMat);
        scene.add(sunGlow);

        // ---------- Planets ----------
        const planets = [
            { name: "MERCURY", size: 2, distance: 30, color: 0xcccccc, orbitColor: 0xffffff, speed: 0.004, info: "Smallest planet, closest to the Sun." },
            { name: "VENUS", size: 3.5, distance: 45, color: 0xffd700, orbitColor: 0xffff00, speed: 0.003, info: "Hottest planet due to thick atmosphere." },
            { name: "EARTH", size: 4, distance: 60, color: 0x4a90e2, orbitColor: 0x00ffff, speed: 0.002, info: "Our home planet, the blue marble." },
            { name: "MARS", size: 3, distance: 80, color: 0xff6347, orbitColor: 0xff4500, speed: 0.0018, info: "The red planet, possible future colony." },
            { name: "JUPITER", size: 10, distance: 120, color: 0xdaa520, orbitColor: 0xffd700, speed: 0.001, info: "Largest planet in the Solar System." },
            { name: "SATURN", size: 9, distance: 160, color: 0xf4a460, orbitColor: 0xffa500, speed: 0.0008, info: "Known for its rings." },
            { name: "URANUS", size: 6, distance: 200, color: 0x4fd0e7, orbitColor: 0x00ffff, speed: 0.0006, info: "Ice giant with a tilted axis." },
            { name: "NEPTUNE", size: 6, distance: 240, color: 0x4166f5, orbitColor: 0x0000ff, speed: 0.0005, info: "Furthest planet, strong winds." },
        ];

        const planetMeshes: any[] = [];

        const makeTextSprite = (message: string) => {
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d")!;
            ctx.font = "28px Arial";
            ctx.fillStyle = "white";
            ctx.fillText(message, 0, 28);
            const texture = new THREE.CanvasTexture(canvas);
            const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
            const sprite = new THREE.Sprite(material);
            sprite.scale.set(20, 10, 1);
            return sprite;
        }

        planets.forEach(planet => {
            const orbitGeo = new THREE.RingGeometry(planet.distance - 0.1, planet.distance + 0.1, 128); // thinner
            const orbitMat = new THREE.MeshBasicMaterial({
                color: planet.orbitColor,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.8, // brighter
            });
            const orbit = new THREE.Mesh(orbitGeo, orbitMat);
            orbit.rotation.x = Math.PI / 2;
            scene.add(orbit);

            const geo = new THREE.SphereGeometry(planet.size, 32, 32);
            const mat = new THREE.MeshStandardMaterial({
                color: planet.color,
                metalness: 0.1,
                roughness: 0.7,
            });
            const mesh = new THREE.Mesh(geo, mat);

            // Label
            const label = makeTextSprite(planet.name);
            mesh.add(label);
            label.position.set(0, planet.size + 5, 0);

            scene.add(mesh);

            planetMeshes.push({
                mesh,
                distance: planet.distance,
                speed: planet.speed,
                angle: Math.random() * Math.PI * 2,
                name: planet.name,
                info: planet.info,
            });
        });

        // ---------- Camera setup ----------
        camera.position.set(0, 100, 200);
        camera.lookAt(0, 0, 0);

        const rotationSpeed = 0.005;
        const zoomSpeed = 1.5; // faster zoom
        let isRotating = false;
        let previousX = 0;
        let previousY = 0;

        const spherical = {
            radius: Math.sqrt(camera.position.x ** 2 + camera.position.y ** 2 + camera.position.z ** 2),
            theta: Math.atan2(camera.position.x, camera.position.z),
            phi: Math.acos(camera.position.y / Math.sqrt(camera.position.x ** 2 + camera.position.y ** 2 + camera.position.z ** 2)),
        };

        const updateCameraPosition = () => {
            camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
            camera.position.y = spherical.radius * Math.cos(spherical.phi);
            camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
            camera.lookAt(0, 0, 0);
        };

        // ---------- Pointer handlers ----------
        const handlePointerDown = (ev: PointerEvent) => {
            ev.preventDefault();
            isRotating = true;
            previousX = ev.clientX;
            previousY = ev.clientY;
            try { canvas.setPointerCapture(ev.pointerId); } catch { }
            canvas.style.cursor = "grabbing";
        };

        const handlePointerMove = (ev: PointerEvent) => {
            ev.preventDefault();
            if (!isRotating) return;
            const deltaX = ev.clientX - previousX;
            const deltaY = ev.clientY - previousY;
            spherical.theta += deltaX * rotationSpeed;
            spherical.phi += deltaY * rotationSpeed;
            spherical.phi = Math.max(0.01, Math.min(Math.PI - 0.01, spherical.phi));
            updateCameraPosition();
            previousX = ev.clientX;
            previousY = ev.clientY;
        };

        const handlePointerUp = (ev: PointerEvent) => {
            ev.preventDefault();
            isRotating = false;
            try { canvas.releasePointerCapture(ev.pointerId); } catch { }
            canvas.style.cursor = "grab";
        };

        // ---------- Raycaster for cursor-based zoom & click ----------
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();

        const handleWheel = (ev: WheelEvent) => {
            ev.preventDefault();
            const rect = canvas.getBoundingClientRect();
            mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);

            let zoomTarget: THREE.Vector3;
            const intersects = raycaster.intersectObjects(planetMeshes.map(p => p.mesh));
            if (intersects.length > 0) {
                zoomTarget = intersects[0].point;
            } else {
                zoomTarget = raycaster.ray.origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(100));
            }

            const dir = new THREE.Vector3().subVectors(zoomTarget, camera.position).normalize();
            camera.position.addScaledVector(dir, ev.deltaY * zoomSpeed);
        };

        const handleClick = (ev: MouseEvent) => {
            const rect = canvas.getBoundingClientRect();
            mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(planetMeshes.map(p => p.mesh));
            if (intersects.length > 0) {
                const clicked = planetMeshes.find(p => p.mesh === intersects[0].object);
                if (clicked) alert(`${clicked.name}: ${clicked.info}`);
            }
        };

        canvas.addEventListener("pointerdown", handlePointerDown, { passive: false });
        canvas.addEventListener("pointermove", handlePointerMove, { passive: false });
        canvas.addEventListener("pointerup", handlePointerUp);
        canvas.addEventListener("wheel", handleWheel, { passive: false });
        canvas.addEventListener("click", handleClick);

        // ---------- Animation ----------
        let frameId = 0;
        const animate = () => {
            frameId = requestAnimationFrame(animate);
            planetMeshes.forEach(p => {
                p.angle += p.speed;
                p.mesh.position.x = Math.cos(p.angle) * p.distance;
                p.mesh.position.z = Math.sin(p.angle) * p.distance;
                p.mesh.rotation.y += 0.003;
            });
            sun.rotation.y += 0.001;
            renderer.render(scene, camera);
        };
        animate();

        setIsLoading(false);

        return () => {
            cancelAnimationFrame(frameId);
            canvas.removeEventListener("pointerdown", handlePointerDown as any);
            canvas.removeEventListener("pointermove", handlePointerMove as any);
            canvas.removeEventListener("pointerup", handlePointerUp as any);
            canvas.removeEventListener("wheel", handleWheel as any);
            canvas.removeEventListener("click", handleClick);
            if (container && container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
            renderer.dispose();
        };
    }, []);

    return (
        <div className="relative w-full h-full" style={{ minHeight: "100%" }}>
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black">
                    <div className="text-white">Loading...</div>
                </div>
            )}
            <div ref={mountRef} className="w-full h-full" />
        </div>
    );
}
