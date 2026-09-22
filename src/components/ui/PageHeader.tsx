"use client";

import React from "react";
import { LucideIcon } from "lucide-react";
import Image from "next/image";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon | React.ComponentType<{ size?: number; className?: string }>;
  action?: React.ReactNode;
  badge?: string;
}

export default function PageHeader({ title, subtitle, icon: Icon, action, badge }: PageHeaderProps) {
  const badgeText = badge || title;

  return (
    <div 
      className="relative overflow-hidden rounded-3xl w-full flex items-center shadow-sm min-h-[160px] md:min-h-[200px] lg:min-h-[220px] h-auto bg-[#E7EDFA]-alt"
      // style={{ 
      //   background: 'linear-gradient(to right, #F0F8FA, #DEEFF4)' 
      // }}
    >
      {/* 7 Decorative Circles */}
      <div className="absolute inset-0 w-full h-full pointer-events-none z-0">
        
        {/* Circle 1: Left Wave 1 (Lightest) */}
        <div 
          className="absolute rounded-full"
          style={{ width: '1000px', height: '1000px', bottom: '-650px', right: '-350px', backgroundColor: '#AEE4E6' }} 
        />
        
        {/* Circle 2: Left Wave 2 */}
        <div 
          className="absolute rounded-full"
          style={{ width: '800px', height: '800px', bottom: '-550px', right: '-250px', backgroundColor: '#75D2D6' }} 
        />

        {/* Circle 3: Left Wave 3 */}
        <div 
          className="absolute rounded-full"
          style={{ width: '600px', height: '600px', bottom: '-450px', right: '-150px', backgroundColor: '#3BBEC4' }} 
        />

        {/* Circle 4: Left Wave 4 (Darkest left) */}
        <div 
          className="absolute rounded-full"
          style={{ width: '440px', height: '440px', bottom: '-370px', right: '-70px', backgroundColor: '#168B93' }} 
        />

        {/* Circle 5: Right Wave 1 (Top Right) */}
        <div 
          className="absolute rounded-full"
          style={{ width: '300px', height: '300px', top: '-150px', right: '-100px', backgroundColor: '#2A9CA4' }} 
        />

        {/* Circle 6: Right Wave 2 (Far Right Bottom) */}
        <div 
          className="absolute rounded-full"
          style={{ width: '300px', height: '300px', bottom: '-150px', right: '-150px', backgroundColor: '#106774' }} 
        />

        {/* Circle 7: White Glow behind avatar */}
        <div 
          className="absolute rounded-full blur-3xl"
          style={{ width: '250px', height: '250px', bottom: '-20px', right: '80px', backgroundColor: 'rgba(255,255,255,0.7)' }} 
        />
        
        {/* 3 Stars */}
        {/* Star 1: Left Teal */}
        <svg 
          className="absolute fill-current drop-shadow-sm" 
          style={{ top: '16%', right: '28%', width: '46px', height: '46px', color: '#168B93' }} 
          viewBox="0 0 24 24"
        >
          <path d="M12 0C12 6.62742 6.62742 12 0 12C6.62742 12 12 17.3726 12 24C12 17.3726 17.3726 12 24 12C17.3726 12 12 6.62742 12 0Z" />
        </svg>
        
        {/* Star 2: Top Light Cyan */}
        <svg 
          className="absolute fill-current drop-shadow-sm" 
          style={{ top: '15%', right: '8%', width: '48px', height: '48px', color: '#B4E9EB' }} 
          viewBox="0 0 24 24"
        >
          <path d="M12 0C12 6.62742 6.62742 12 0 12C6.62742 12 12 17.3726 12 24C12 17.3726 17.3726 12 24 12C17.3726 12 12 6.62742 12 0Z" />
        </svg>
        
        {/* Star 3: Far Right White */}
        <svg 
          className="absolute fill-current drop-shadow-sm" 
          style={{ top: '50%', right: '5%', width: '54px', height: '54px', color: '#ffffff' }} 
          viewBox="0 0 24 24"
        >
          <path d="M12 0C12 6.62742 6.62742 12 0 12C6.62742 12 12 17.3726 12 24C12 17.3726 17.3726 12 24 12C17.3726 12 12 6.62742 12 0Z" />
        </svg>

      </div>

      {/* Content */}
      <div className="relative z-10 flex w-full flex-col justify-center p-6 md:p-8">
        <div className="flex-1 w-full sm:w-1/2 flex flex-col items-start justify-center gap-1 md:gap-2">
          {/* Badge */}
          <span 
            className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm"
            style={{ backgroundColor: '#CBE4F7', color: '#138A95' }}
          >
            {badgeText}
          </span>
          
          {/* Title */}
          <h1 
            className="text-2xl md:text-4xl font-extrabold tracking-tight flex items-center gap-2"
            style={{ color: '#051322' }}
          >
            {Icon && <Icon size={32} className="shrink-0" style={{ color: '#051322' }} />}
            {title}
          </h1>
          
          {/* Subtitle */}
          {subtitle && (
            <p 
              className="text-sm md:text-base font-semibold leading-relaxed mt-1"
              style={{ color: 'rgba(5, 19, 34, 0.85)' }}
            >
              {subtitle}
            </p>
          )}

          {/* Action */}
          {action && <div className="mt-4 flex flex-wrap items-center gap-3">{action}</div>}
        </div>
      </div>

      {/* Avatar - Big, half body, cropped at bottom */}
      <div 
        className="hidden sm:block absolute z-20 pointer-events-none"
        style={{ right: '10%', bottom: '-40px' }}
      >
        <Image 
          src="/ava-internity.png" 
          alt="Avatar Internity" 
          className="object-contain drop-shadow-xl" 
          width={320}
          height={320}
          style={{ width: 'auto', height: 'auto' }}
        />
      </div>

    </div>
  );
}

