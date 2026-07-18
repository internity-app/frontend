"use client";

import React, { useRef, useState, useEffect } from "react";
import { Trash2, Save, PenTool } from "lucide-react";
import Button from "./Button";

interface SignaturePadProps {
  onSave: (blob: Blob) => void;
  isSaving?: boolean;
  height?: number;
  width?: number;
}

export default function SignaturePad({
  onSave,
  isSaving = false,
  height = 180,
  width = 400
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Initialize canvas context parameters
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#18181b"; // zinc-900
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ("touches" in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ("touches" in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (blob) {
        onSave(blob);
      }
    }, "image/png");
  };

  return (
    <div className="space-y-4">
      <div className="relative border border-zinc-200 rounded-lg bg-zinc-50/50 p-2 overflow-hidden flex flex-col items-center justify-center">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="bg-white border border-zinc-100 rounded shadow-xs cursor-crosshair touch-none max-w-full"
        />
        <div className="absolute top-1/2 left-0 right-0 border-t border-dashed border-zinc-200 pointer-events-none transform -translate-y-1/2 opacity-60"></div>
        <span className="text-[10px] text-zinc-400 font-semibold mt-2 flex items-center gap-1">
          <PenTool size={10} />
          Area Tanda Tangan (Touch Screen / Mouse support)
        </span>
      </div>

      <div className="flex justify-between items-center pt-3 border-t border-zinc-100">
        <button
          type="button"
          onClick={clearCanvas}
          disabled={isSaving}
          className="px-3 py-1.5 text-xs text-zinc-600 hover:text-zinc-950 font-bold flex items-center gap-1 hover:bg-zinc-100 rounded transition cursor-pointer disabled:opacity-50"
        >
          <Trash2 size={12} />
          Bersihkan Pad
        </button>

        <Button
          type="button"
          variant="solid"
          onClick={handleSave}
          disabled={isSaving}
          isLoading={isSaving}
          className="flex items-center gap-1.5"
        >
          <Save size={14} />
          Simpan Tanda Tangan Master
        </Button>
      </div>
    </div>
  );
}
