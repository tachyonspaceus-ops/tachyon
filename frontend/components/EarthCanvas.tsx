"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function EarthCanvas() {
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
      0.01,
      5000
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

    // Stars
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

    const ambientLight = new THREE.AmbientLight(0x404040, 2.5);
    scene.add(ambientLight);
    const sunLight = new THREE.PointLight(0xffffff, 2, 1000);
    scene.add(sunLight);

    const sunGeo = new THREE.SphereGeometry(12, 32, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0x826E00 });
    const sun = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sun);

    const glowGeo = new THREE.SphereGeometry(15, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.1,
    });
    const sunGlow = new THREE.Mesh(glowGeo, glowMat);
    scene.add(sunGlow);

    // Planets (Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune)
    const planets = [
      { size: 1.5, distance: 30, color: 0xcccccc, orbitColor: 0x1E40AF, speed: 0.004, hasRings: false },
      { size: 3.7, distance: 45, color: 0xffd700, orbitColor: 0xB91C1C, speed: 0.003, hasRings: false },
      { size: 4, distance: 60, color: 0x4a90e2, orbitColor: 0x059669, speed: 0.002, hasRings: false },
      { size: 2.1, distance: 80, color: 0xff6347, orbitColor: 0x7C3AED, speed: 0.0018, hasRings: false },
      { size: 11, distance: 120, color: 0xdaa520, orbitColor: 0xEA580C, speed: 0.001, hasRings: false },
      { size: 9.5, distance: 160, color: 0xf4a460, orbitColor: 0x0891B2, speed: 0.0008, hasRings: true, ringInner: 1.6, ringOuter: 2, ringColour: 0xffcc66 },
      { size: 4, distance: 200, color: 0x4fd0e7, orbitColor: 0xFBBF24, speed: 0.0006, hasRings: true, ringInner: 1.4, ringOuter: 1.8, ringColour: 0x66ddff },
      { size: 3.9, distance: 240, color: 0x4166f5, orbitColor: 0xDB2777, speed: 0.0005, hasRings: false },
    ];

    const planetMeshes: any[] = [];

    planets.forEach(planet => {
      const orbitGeo = new THREE.RingGeometry(planet.distance - 0.1, planet.distance + 0.1, 128);
      const orbitMat = new THREE.MeshBasicMaterial({
        color: planet.orbitColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      });
      const orbit = new THREE.Mesh(orbitGeo, orbitMat);
      orbit.rotation.x = Math.PI / 2;
      scene.add(orbit);

      const geo = new THREE.SphereGeometry(planet.size, 32, 32);
      const mat = new THREE.MeshStandardMaterial({
        color: planet.color,
        metalness: 0.3,
        roughness: 0.4,
        emissive: planet.color,
        emissiveIntensity: 0.3,
      });
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);

      // Add rings for Saturn and Uranus
      let rings = null;
      if (planet.hasRings) {
        const innerRadius = planet.size * (planet.ringInner || 1.5);
        const outerRadius = planet.size * (planet.ringOuter || 2.5);
        const ringGeo = new THREE.RingGeometry(innerRadius, outerRadius, 64);

        // Saturn gets golden rings, Uranus gets icy blue rings
        const ringColor = planet.hasRings ? planet.ringColour : "None";
        const ringMat = new THREE.MeshBasicMaterial({
          color: ringColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.95,
        });
        rings = new THREE.Mesh(ringGeo, ringMat);
        rings.rotation.x = Math.PI / 2;
        mesh.add(rings);
      }

      planetMeshes.push({
        mesh,
        rings,
        distance: planet.distance,
        speed: planet.speed,
        angle: Math.random() * Math.PI * 2
      });
    });

    // Camera setup
    camera.position.set(0, 100, 200);
    camera.lookAt(0, 0, 0);

    const rotationSpeed = 0.005;
    const zoomSpeed = 1.5;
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

    // Pointer handlers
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

    // Simplified wheel handler - no raycasting
    const handleWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      spherical.radius += ev.deltaY * zoomSpeed;
      spherical.radius = Math.max(50, Math.min(500, spherical.radius));
      updateCameraPosition();
    };

    canvas.addEventListener("pointerdown", handlePointerDown, { passive: false });
    canvas.addEventListener("pointermove", handlePointerMove, { passive: false });
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("wheel", handleWheel, { passive: false });

    // Animation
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