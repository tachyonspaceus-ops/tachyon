"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Menu } from 'lucide-react';

interface ModuleData {
  name: string;
  date: string;
  country: string;
  description: string;
}

const modulesData: ModuleData[] = [
  { 
    name: "Zarya", 
    date: "1998, 20 November", 
    country: "Russia",
    description: "The first component launched. It provided initial propulsion and power to the fledgling station." 
  },
  { 
    name: "Unity (Node 1)", 
    date: "1998, 4 December", 
    country: "USA",
    description: "The first U.S.-built component. It serves as a connecting hub for other modules, including Zarya and Destiny." 
  },
  { 
    name: "Zvezda", 
    date: "2000, 26 July", 
    country: "Russia",
    description: "The Russian Service Module. It provides the station's primary life support systems and living quarters." 
  },
  { 
    name: "Destiny", 
    date: "2001, 7 February", 
    country: "USA",
    description: "The U.S. Laboratory Module. It is the primary research facility for scientific experiments." 
  },
  { 
    name: "Columbus", 
    date: "2008, 7 February", 
    country: "Europe (ESA)",
    description: "Europe's largest contribution to the ISS. It's dedicated to fluid physics, materials science, and life sciences." 
  },
];

const ISSLandingPage: React.FC = () => {
  const [currentModuleIndex, setCurrentModuleIndex] = useState(0);
  const [isIntroComplete, setIsIntroComplete] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  
  const totalModules = modulesData.length;

  useEffect(() => {
    const introTimeout = setTimeout(() => {
      setIsIntroComplete(true);
    }, 1000);
    return () => clearTimeout(introTimeout);
  }, []);

  const goToNextModule = useCallback(() => {
    setCurrentModuleIndex((prevIndex) => (prevIndex + 1) % totalModules);
  }, [totalModules]);

  const goToPrevModule = useCallback(() => {
    setCurrentModuleIndex((prevIndex) => (prevIndex - 1 + totalModules) % totalModules);
  }, [totalModules]);

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const parallaxOffset = scrollY * 0.15;
  const currentModule = modulesData[currentModuleIndex];
  const moduleCounter = `${String(currentModuleIndex + 1).padStart(2, '0')} / ${String(totalModules).padStart(2, '0')}`;
  const earthScaleClass = isIntroComplete ? 'scale-100 opacity-70' : 'scale-[1.5] opacity-100';
  const contentFadeClass = isIntroComplete ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8';

  return (
    <div className="bg-[#050505] text-white h-screen antialiased" style={{ fontFamily: "'Inter', Arial, sans-serif" }}>
      {/* Background Container */}
      <div
        className="fixed inset-0 z-0"
        style={{
          transform: `translateY(${parallaxOffset}px)`,
          transition: 'transform 0.1s ease-out'
        }}
      >
        <div className="absolute inset-0 bg-black/80"></div>
        <div
          className={`absolute inset-0 bg-cover bg-center transition-all duration-[2000ms] ease-out ${earthScaleClass}`}
          style={{ backgroundImage: "url('/images/earth_bg.jpg')", backgroundPosition: 'center', backgroundSize: 'cover' }}
        ></div>
        <div className="absolute w-full h-[400px] blur-3xl opacity-30 bg-blue-500/50 top-0"></div>
      </div>

      {/* Content Container */}
      <div className={`relative z-10 transition-all duration-1000 delay-1000 ${contentFadeClass}`}>
        <header className="fixed top-0 left-0 right-0 p-6 flex justify-between items-center z-20 backdrop-blur-sm bg-black/10">
          <div className="text-xl font-extrabold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-200">
            NASA / ESA
          </div>
          <button className="p-2 rounded-full hover:bg-white/10 transition">
            <Menu className="w-6 h-6" />
          </button>
        </header>

        <section className="h-screen flex flex-col justify-center items-start p-8 md:p-16 pt-32">
          <div className="max-w-4xl space-y-8">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">
              Welcome to
            </p>
            <h1 className="text-7xl md:text-9xl font-extrabold leading-none tracking-tight">
              International
            </h1>
            <h1 className="text-7xl md:text-9xl font-extrabold leading-none tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-500">
              Space Station
            </h1>
            <button
            className="mt-8 px-6 py-3 rounded-lg text-white font-semibold uppercase tracking-widest transition duration-300"
  style={{
    backgroundImage: "linear-gradient(90deg, #7c3aed, #8b5cf6)",
    boxShadow: "0 0 10px #8b5cf6",
  }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 20px #8b5cf6';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 10px #8b5cf6';
              }}
            >
              Get Started
            </button>
          </div>
        </section>

        {/* Add your other sections here as needed */}
      </div>
    </div>
  );
};

export default ISSLandingPage;
