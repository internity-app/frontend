"use client";

import React, { useEffect, useState } from "react";

export default function LoadingScreen() {
  const [activeDot, setActiveDot] = useState(-1);
  const [isExiting, setIsExiting] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const hasLoadedBefore = sessionStorage.getItem("hasLoadedBefore");
    if (hasLoadedBefore) {
      setIsLoaded(true);
      return;
    }

    const dotInterval = setInterval(() => {
      setActiveDot((prev) => {
        if (prev < 4) {
          return prev + 1;
        } else {
          clearInterval(dotInterval);
          setTimeout(() => {
            setIsExiting(true);
            sessionStorage.setItem("hasLoadedBefore", "true");
            setTimeout(() => {
              setIsLoaded(true);
            }, 700);
          }, 300);
          return 5;
        }
      });
    }, 250);

    return () => clearInterval(dotInterval);
  }, []);

  if (isLoaded) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white transition-transform duration-700 ease-in-out ${
        isExiting ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="flex flex-col items-center space-y-6">
        <div className="flex items-center gap-3">
          <div className="grid grid-cols-3 gap-1">
            <div className="h-3 w-3 rounded bg-zinc-950"></div>
            <div className="h-3 w-3 rounded bg-zinc-950"></div>
            <div className="h-3 w-3 rounded bg-zinc-950"></div>
            <div className="h-3 w-3 rounded bg-zinc-950"></div>
            <div className="h-3 w-3 rounded bg-zinc-300"></div>
            <div className="h-3 w-3 rounded bg-zinc-300"></div>
            <div className="h-3 w-3 rounded bg-zinc-950"></div>
            <div className="h-3 w-3 rounded bg-zinc-300"></div>
            <div className="h-3 w-3 rounded bg-zinc-300"></div>
          </div>
          <span className="text-3xl font-extrabold tracking-tight text-zinc-950">
            Internity
          </span>
        </div>

        <div className="flex gap-2">
          {[0, 1, 2, 3, 4].map((index) => (
            <div
              key={index}
              className={`h-3 w-3 rounded-full transition-all duration-300 ease-out ${
                activeDot >= index 
                  ? "bg-zinc-950 scale-110 shadow-sm" 
                  : "bg-zinc-200 scale-100"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
