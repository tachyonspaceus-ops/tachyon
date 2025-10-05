"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { X } from "lucide-react";

let maxNodes: number = 200;
interface Node {
    id: string;
    labels: string[];
    properties: {
        [key: string]: any;
    };
    relevance_score?: number | null;
}


interface Relationship {
    id: string | null;
    type: string | null;
    start: string | null;
    end: string | null;
    properties: Record<string, any> | null;
}


export default function GraphViewer() {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [selectedNode, setSelectedNode] = useState<Node | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [nodeCount, setNodeCount] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const lastHighlightedRef = useRef<{ mesh: THREE.Mesh; originalColor: THREE.Color } | null>(null);


    const closeModal = () => {
        setShowModal(false);
        setSelectedNode(null);
    };


    const renderNodeData = (node: Node | null) => {
        if (!node) return null;


        const allData = {
            ...node.properties,
            node_id: node.id,
            labels: node.labels?.join(", ") || "N/A",
            relevance_score: node.relevance_score,
        };


        return (
            <div className="space-y-3">
                {Object.entries(allData).map(([key, value]) => {
                    if (value === null || value === undefined || value === "") return null;


                    const formattedKey = key
                        .replace(/_/g, " ")
                        .replace(/([A-Z])/g, " $1")
                        .replace(/^./, (str) => str.toUpperCase());


                    return (
                        <div key={key} className="border-b border-gray-700 pb-2">
                            <span className="text-gray-400 text-sm font-medium">{formattedKey}:</span>
                            <p className="text-white mt-1 break-words">
                                {typeof value === "object" && value !== null
                                    ? JSON.stringify(value, null, 2)
                                    : String(value)}
                            </p>
                        </div>
                    );
                })}
            </div>
        );
    };


    useEffect(() => {
        if (!mountRef.current) return;
        const container = mountRef.current;


        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a1520);


        // Dimmer background stars
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 8000;
        const starPositions = new Float32Array(starCount * 3);
        const starSizes = new Float32Array(starCount);


        for (let i = 0; i < starCount; i++) {
            const radius = 1500;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;


            starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            starPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            starPositions[i * 3 + 2] = radius * Math.cos(phi);

            starSizes[i] = Math.random() * 1.2 + 0.3;
        }


        starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        starGeometry.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));


        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.8,
            transparent: true,
            opacity: 0.3,
            sizeAttenuation: true,
        });


        const stars = new THREE.Points(starGeometry, starMaterial);
        scene.add(stars);


        const camera = new THREE.PerspectiveCamera(
            60,
            container.clientWidth / container.clientHeight,
            0.1,
            3000
        );
        camera.position.set(0, 50, 300);


        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        container.appendChild(renderer.domElement);


        // Ambient light for subtle illumination
        const ambientLight = new THREE.AmbientLight(0x404060, 0.5);
        scene.add(ambientLight);


        // Manual camera controls
        let isDragging = false;
        let previousMousePosition = { x: 0, y: 0 };
        let cameraRotation = { x: 0.15, y: 0 };
        let cameraDistance = 300;


        const handleMouseDown = (e: MouseEvent) => {
            isDragging = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };
        };


        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging) return;


            const deltaX = e.clientX - previousMousePosition.x;
            const deltaY = e.clientY - previousMousePosition.y;


            cameraRotation.y += deltaX * 0.005;
            cameraRotation.x += deltaY * 0.005;


            cameraRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, cameraRotation.x));


            previousMousePosition = { x: e.clientX, y: e.clientY };
        };


        const handleMouseUp = () => {
            isDragging = false;
        };


        const handleWheel = (e: WheelEvent) => {
            e.preventDefault();

            const rect = renderer.domElement.getBoundingClientRect();
            const mouse = new THREE.Vector2(
                ((e.clientX - rect.left) / rect.width) * 2 - 1,
                -((e.clientY - rect.top) / rect.height) * 2 + 1
            );

            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera(mouse, camera);

            const isTouchpad = Math.abs(e.deltaY) < 50;
            const sensitivity = isTouchpad ? 20 : 50;
            const zoomAmount = e.deltaY > 0 ? -sensitivity : sensitivity;

            camera.position.addScaledVector(raycaster.ray.direction, zoomAmount);

            cameraDistance = camera.position.length();
            cameraDistance = Math.max(50, Math.min(2000, cameraDistance));

            const spherical = new THREE.Spherical().setFromVector3(camera.position);
            cameraRotation.x = Math.PI / 2 - spherical.phi;
            cameraRotation.y = spherical.theta;
        };


        renderer.domElement.addEventListener("mousedown", handleMouseDown);
        renderer.domElement.addEventListener("mousemove", handleMouseMove);
        renderer.domElement.addEventListener("mouseup", handleMouseUp);
        renderer.domElement.addEventListener("wheel", handleWheel, { passive: false });


        const nodeMeshes: Record<string, THREE.Mesh> = {};
        const connectionLines: THREE.Line[] = [];

        // Star sprite with consistent glow for all nodes
        const createStarSprite = (color: number, size: number, brightness: number): THREE.Sprite => {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext('2d')!;

            const centerX = 128;
            const centerY = 128;
            const colorObj = new THREE.Color(color);

            // Draw bright cross rays (4 directions)
            ctx.shadowBlur = 20;
            ctx.shadowColor = `rgba(${colorObj.r * 255}, ${colorObj.g * 255}, ${colorObj.b * 255}, 0.8)`;

            for (let i = 0; i < 4; i++) {
                const angle = (i * Math.PI) / 2;
                const gradient = ctx.createLinearGradient(
                    centerX,
                    centerY,
                    centerX + Math.cos(angle) * 40,
                    centerY + Math.sin(angle) * 40
                );

                gradient.addColorStop(0, `rgba(255, 255, 255, ${brightness})`);
                gradient.addColorStop(0.3, `rgba(${colorObj.r * 255}, ${colorObj.g * 255}, ${colorObj.b * 255}, ${brightness * 0.7})`);
                gradient.addColorStop(0.7, `rgba(${colorObj.r * 255}, ${colorObj.g * 255}, ${colorObj.b * 255}, ${brightness * 0.3})`);
                gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

                ctx.fillStyle = gradient;

                // Draw shorter ray from center
                ctx.save();
                ctx.translate(centerX, centerY);
                ctx.rotate(angle);
                ctx.fillRect(0, -1.75, 20, 3.5);
                ctx.restore();
            }

            // Draw bright center core
            const coreGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 8);
            coreGradient.addColorStop(0, `rgba(255, 255, 255, ${brightness})`);
            coreGradient.addColorStop(0.5, `rgba(${colorObj.r * 255}, ${colorObj.g * 255}, ${colorObj.b * 255}, ${brightness * 0.8})`);
            coreGradient.addColorStop(1, `rgba(${colorObj.r * 255}, ${colorObj.g * 255}, ${colorObj.b * 255}, 0)`);

            ctx.fillStyle = coreGradient;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
            ctx.fill();

            const texture = new THREE.Texture(canvas);
            texture.needsUpdate = true;

            const spriteMaterial = new THREE.SpriteMaterial({
                map: texture,
                transparent: true,
                blending: THREE.AdditiveBlending,
            });

            const sprite = new THREE.Sprite(spriteMaterial);
            sprite.scale.set(size, size, 1);
            return sprite;
        };


        const colorMap: Record<string, number> = {
            Paper: 0x88ccff,
            Experiment: 0xffcc88,
            Gene: 0x88ffcc,
            Measurement: 0xff88cc,
            Figure: 0xcc88ff,
            Method: 0x88ff88,
            Organism: 0xffff88,
            Condition: 0xccff88,
            Finding: 0xff8888,
            Table: 0x8888ff,
        };


        // Fetch data
        fetch("/data/knowledge_graph.json")
            .then((res) => {
                if (!res.ok) {
                    throw new Error(`HTTP error! status: ${res.status}`);
                }
                return res.json();
            })
            .then((data: any) => {
                console.log("Data loaded successfully");


                let allNodes: Node[] = [];
                let allRelationships: Relationship[] = [];


                if (Array.isArray(data)) {
                    data.forEach((item: any) => {
                        if (item.graph) {
                            if (item.graph.nodes && Array.isArray(item.graph.nodes)) {
                                allNodes = allNodes.concat(item.graph.nodes);
                            }
                            if (item.graph.relationships && Array.isArray(item.graph.relationships)) {
                                allRelationships = allRelationships.concat(item.graph.relationships);
                            }
                        }
                    });
                }


                allNodes = allNodes.map(node => ({
                    ...node,
                    labels: node.labels || [],
                    properties: node.properties || {},
                    relevance_score: node.relevance_score ?? null
                }));


                allRelationships = allRelationships.filter(rel =>
                    rel && rel.start && rel.end && rel.type
                );


                console.log("Loaded nodes:", allNodes.length);
                console.log("Loaded relationships:", allRelationships.length);


                if (allNodes.length === 0) {
                    setError("No nodes found in data file");
                    return;
                }


                const connectionCount: Record<string, number> = {};
                allNodes.forEach(node => {
                    connectionCount[node.id] = 0;
                });


                allRelationships.forEach(rel => {
                    if (connectionCount[rel.start!] !== undefined) {
                        connectionCount[rel.start!]++;
                    }
                    if (connectionCount[rel.end!] !== undefined) {
                        connectionCount[rel.end!]++;
                    }
                });


                const sortedNodes = [...allNodes]
                    .sort((a, b) => {
                        const scoreA = a.relevance_score ?? 0;
                        const scoreB = b.relevance_score ?? 0;
                        if (scoreA !== scoreB) {
                            return scoreB - scoreA;
                        }
                        return connectionCount[b.id] - connectionCount[a.id];
                    })
                    .slice(0, maxNodes);


                console.log("Top nodes selected");
                setNodeCount(sortedNodes.length);
                setError(null);


                const selectedNodeIds = new Set(sortedNodes.map(n => n.id));


                const filteredRelationships = allRelationships.filter(rel =>
                    selectedNodeIds.has(rel.start!) && selectedNodeIds.has(rel.end!)
                );


                console.log("Filtered relationships:", filteredRelationships.length);


                // Distribute nodes in 3D space
                sortedNodes.forEach((node, index) => {
                    const connections = connectionCount[node.id];
                    const relevance = node.relevance_score ?? 0;

                    // Node sizing
                    const baseSize = 2.5;
                    const sizeMultiplier = 1 + (relevance / 15) + (connections / 30);
                    const starSize = baseSize * Math.min(sizeMultiplier, 2.5);

                    const brightness = 0.9;

                    // 3D positioning
                    const phi = Math.acos(-1 + (2 * index) / sortedNodes.length);
                    const theta = Math.sqrt(sortedNodes.length * Math.PI) * phi;
                    const radius = 150 + Math.random() * 100;

                    const x = radius * Math.cos(theta) * Math.sin(phi);
                    const y = (Math.random() - 0.5) * 150;
                    const z = radius * Math.sin(theta) * Math.sin(phi);


                    const firstLabel = (node.labels && node.labels.length > 0) ? node.labels[0] : "Unknown";
                    const color = colorMap[firstLabel] || 0xffffff;

                    // Create visible halo mesh for all nodes
                    const geometry = new THREE.SphereGeometry(starSize * 2, 32, 32);
                    const material = new THREE.MeshBasicMaterial({
                        color: color,
                        transparent: true,
                        opacity: 0.1,
                        depthWrite: false,
                    });
                    const mesh = new THREE.Mesh(geometry, material);
                    mesh.position.set(x, y, z);

                    // Add main star sprite
                    const starSprite = createStarSprite(color, starSize * 10, brightness * 0.7);
                    mesh.add(starSprite);

                    // Add glow to ALL nodes - not just important ones
                    const glowSprite = createStarSprite(color, starSize * 14, brightness * 0.25);
                    mesh.add(glowSprite);


                    let nodeName = node.properties?.title || node.properties?.symbol ||
                        node.properties?.species || node.properties?.technique ||
                        node.properties?.id || node.id;


                    const words = String(nodeName).split(' ');
                    const displayText = words.slice(0, 3).join(' ') + (words.length > 3 ? '...' : '');


                    const canvas = document.createElement("canvas");
                    const ctx = canvas.getContext("2d")!;
                    ctx.font = "bold 18px Arial";
                    const metrics = ctx.measureText(displayText);
                    canvas.width = Math.max(metrics.width + 30, 140);
                    canvas.height = 50;
                    ctx.font = "bold 18px Arial";
                    ctx.fillStyle = "rgba(255, 255, 255, 1)";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.shadowBlur = 12;
                    ctx.shadowColor = "rgba(0, 0, 0, 1)";
                    ctx.fillText(displayText, canvas.width / 2, canvas.height / 2);


                    const texture = new THREE.CanvasTexture(canvas);
                    const label = new THREE.Sprite(
                        new THREE.SpriteMaterial({ map: texture, transparent: true })
                    );
                    const scale = Math.min(canvas.width / 8, 50);
                    label.scale.set(scale, 10, 1);
                    mesh.add(label);
                    label.position.set(0, starSize * 4, 0);


                    (mesh as any).userData = { ...node, connectionCount: connections };
                    scene.add(mesh);
                    nodeMeshes[node.id] = mesh;
                });


                console.log("Created", Object.keys(nodeMeshes).length, "star nodes");


                // Create brighter, thicker connection lines
                filteredRelationships.forEach((rel) => {
                    const start = nodeMeshes[rel.start!];
                    const end = nodeMeshes[rel.end!];
                    if (start && end) {
                        const points = [start.position.clone(), end.position.clone()];
                        const geometry = new THREE.BufferGeometry().setFromPoints(points);
                        const material = new THREE.LineBasicMaterial({
                            color: 0x88aacc,
                            transparent: true,
                            opacity: 0.45,
                            linewidth: 2,
                        });
                        const line = new THREE.Line(geometry, material);
                        scene.add(line);
                        connectionLines.push(line);
                    }
                });


                console.log("Created", connectionLines.length, "connection lines");
            })
            .catch((err) => {
                console.error("Failed to load graph JSON:", err);
                setError(`Failed to load data: ${err.message}`);
            });


        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();


        const handleClick = (event: MouseEvent) => {
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;


            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(Object.values(nodeMeshes), true);


            if (intersects.length > 0) {
                const clickedMesh = intersects[0].object as THREE.Mesh;
                const clickedNode = (clickedMesh as any).userData as Node;


                if (lastHighlightedRef.current) {
                    const mat = lastHighlightedRef.current.mesh.material as THREE.MeshBasicMaterial;
                    mat.opacity = 0.1;
                    mat.color.copy(lastHighlightedRef.current.originalColor);
                }


                if (clickedMesh.material instanceof THREE.MeshBasicMaterial) {
                    lastHighlightedRef.current = {
                        mesh: clickedMesh,
                        originalColor: clickedMesh.material.color.clone(),
                    };
                    clickedMesh.material.opacity = 0.4;
                    clickedMesh.material.color.set(0xffffff);
                }


                setSelectedNode(clickedNode);
                setShowModal(true);
            }
        };


        renderer.domElement.addEventListener("click", handleClick);


        const animate = () => {
            requestAnimationFrame(animate);


            camera.position.x = Math.sin(cameraRotation.y) * Math.cos(cameraRotation.x) * cameraDistance;
            camera.position.y = Math.sin(cameraRotation.x) * cameraDistance;
            camera.position.z = Math.cos(cameraRotation.y) * Math.cos(cameraRotation.x) * cameraDistance;
            camera.lookAt(0, 0, 0);


            // Very gentle starfield rotation
            stars.rotation.y += 0.00001;

            // Subtle twinkling for node stars
            const time = Date.now() * 0.0005;
            Object.values(nodeMeshes).forEach((mesh, index) => {
                mesh.children.forEach((child) => {
                    if (child instanceof THREE.Sprite && child.material.map) {
                        const twinkle = Math.sin(time + index * 0.5) * 0.1 + 0.9;
                        child.material.opacity = twinkle;
                    }
                });
            });


            renderer.render(scene, camera);
        };
        animate();


        const handleResize = () => {
            camera.aspect = container.clientWidth / container.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(container.clientWidth, container.clientHeight);
        };
        window.addEventListener("resize", handleResize);


        return () => {
            window.removeEventListener("resize", handleResize);
            renderer.domElement.removeEventListener("click", handleClick);
            renderer.domElement.removeEventListener("mousedown", handleMouseDown);
            renderer.domElement.removeEventListener("mousemove", handleMouseMove);
            renderer.domElement.removeEventListener("mouseup", handleMouseUp);
            renderer.domElement.removeEventListener("wheel", handleWheel);
            container.removeChild(renderer.domElement);
            renderer.dispose();
        };
    }, []);


    return (
        <div className="relative w-full h-screen bg-slate-900">
            <div ref={mountRef} className="w-full h-full" />


            {error && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-900/90 text-white px-6 py-3 rounded-lg max-w-2xl">
                    {error}
                </div>
            )}


            <div className="absolute top-4 left-4 bg-black/60 text-white px-4 py-2 rounded-lg backdrop-blur-sm border border-white/10">
                {nodeCount > 0 ? `${nodeCount} nodes` : 'Loading...'}
            </div>


            {showModal && selectedNode && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-slate-800 rounded-lg shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col border border-slate-600">
                        <div className="bg-slate-900 px-6 py-4 flex items-center justify-between border-b border-slate-700">
                            <div>
                                <h2 className="text-2xl font-bold text-white">
                                    {selectedNode?.properties?.title ||
                                        selectedNode?.properties?.symbol ||
                                        selectedNode?.properties?.species ||
                                        selectedNode?.properties?.technique ||
                                        selectedNode?.id || "Node Details"}
                                </h2>
                                {(selectedNode as any).connectionCount !== undefined && (
                                    <p className="text-sm text-gray-400 mt-1">
                                        {(selectedNode as any).connectionCount} connections
                                        {selectedNode.relevance_score && ` • Relevance: ${selectedNode.relevance_score}`}
                                    </p>
                                )}
                            </div>
                            <button
                                onClick={closeModal}
                                className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5 text-gray-400" />
                            </button>
                        </div>


                        <div className="p-6 overflow-y-auto flex-1">
                            {selectedNode?.properties?.abstract && (
                                <div className="mb-6 p-4 bg-blue-900/30 border border-blue-700/50 rounded-lg">
                                    <h3 className="text-white font-semibold mb-2">Abstract</h3>
                                    <p className="text-gray-300 text-sm leading-relaxed">
                                        {selectedNode.properties.abstract}
                                    </p>
                                </div>
                            )}


                            {renderNodeData(selectedNode)}
                        </div>


                        <div className="bg-slate-900 px-6 py-4 border-t border-slate-700 flex justify-between items-center">
                            <div className="text-sm text-gray-400">
                                {selectedNode?.labels && selectedNode.labels.length > 0 && (
                                    <span className="px-2 py-1 bg-blue-600/30 rounded text-blue-300">
                                        {selectedNode.labels.join(", ")}
                                    </span>
                                )}
                            </div>
                            <button
                                onClick={closeModal}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}