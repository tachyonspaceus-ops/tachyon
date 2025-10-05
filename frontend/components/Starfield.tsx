"use client";
import { useEffect, useState } from "react";

export default function Starfield() {
  const [stars, setStars] = useState<{ top: string; left: string }[]>([]);

  useEffect(() => {
    const generated = Array.from({ length: 80 }).map(() => ({
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
    }));
    setStars(generated);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden z-0">
      {stars.map((star, i) => (
        <div
          key={i}
          className="w-1 h-1 bg-white rounded-full absolute opacity-80"
          style={{ top: star.top, left: star.left }}
        />
      ))}
    </div>
  );
}
