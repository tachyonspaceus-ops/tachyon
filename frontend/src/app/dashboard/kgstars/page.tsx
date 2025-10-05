"use client";

import dynamic from 'next/dynamic';
import { Rocket, Info, Maximize2 } from 'lucide-react';
import { useState } from 'react';

// Dynamically import to avoid SSR issues with Three.js
const SolarSystemViewer = dynamic(() => import('@components/kgstars'), {
    ssr: false,
    loading: () => (
        <div className="flex items-center justify-center h-full bg-black">
            <div className="text-white text-xl">Loading 3D Solar System...</div>
        </div>
    )
});

export default function SolarSystemPage() {
    const [showInfo, setShowInfo] = useState(true);

    const planetInfo = [
        { name: 'Mercury', distance: '57.9M km', orbitalPeriod: '88 days', moons: 0 },
        { name: 'Venus', distance: '108.2M km', orbitalPeriod: '225 days', moons: 0 },
        { name: 'Earth', distance: '149.6M km', orbitalPeriod: '365 days', moons: 1 },
        { name: 'Mars', distance: '227.9M km', orbitalPeriod: '687 days', moons: 2 },
        { name: 'Jupiter', distance: '778.5M km', orbitalPeriod: '12 years', moons: 95 },
        { name: 'Saturn', distance: '1.4B km', orbitalPeriod: '29 years', moons: 146 },
        { name: 'Uranus', distance: '2.9B km', orbitalPeriod: '84 years', moons: 27 },
        { name: 'Neptune', distance: '4.5B km', orbitalPeriod: '165 years', moons: 14 },
    ];

    return (
        <div className="flex flex-col h-full overflow-hidden bg-gray-900">
            {/* Header */}
       <div className="bg-black text-white p-4 md:p-8" style={{ fontFamily: 'Mona Sans, sans-serif' }}>
         <header className="mb-6 " style={{textAlign: "left", maxWidth: '100%', margin: "0 auto .5rem auto"}}>
            <h1
                style={{
                fontFamily: 'Metrophobic, sans-serif',
                fontWeight: 400,
                fontSize: '2.5rem',
                background: "linear-gradient(90deg,#3b82f6,#a855f7)",
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                WebkitTextFillColor: 'transparent',
                margin: 0,
                letterSpacing: '.07em',
                display: 'block',
                }}
            >
                Knowledge Graph
            </h1>
            <p
                className="text-lg text-gray-400"
                style={{
                fontFamily: 'Mona Sans, sans-serif',
                fontWeight: 400,
                color: '#a1a1aa',
                marginTop: '0.5rem'
                }}
            >
                Explore our interactive 3D knowledge graph model
            </p>
            </header>
        </div>

            <div className="flex-1 flex overflow-hidden">
                {/* 3D Viewer */}
                <div className="flex-1 relative">
                    <SolarSystemViewer />
                </div>


            </div>
        </div>
    );
}