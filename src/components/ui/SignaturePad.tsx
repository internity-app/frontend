import React, { useRef, useState, useEffect } from "react";
import Button from "./Button";
import { Eraser } from "lucide-react";

interface SignaturePadProps {
  onSave: (blob: Blob | null) => void;
  width?: number;
  height?: number;
}

export default function SignaturePad({ onSave, width = 400, height = 200 }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#1e293b"; // navy color
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, []);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    // Calculate scale factors
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let x, y;
    if ("touches" in e) {
      x = (e.touches[0].clientX - rect.left) * scaleX;
      y = (e.touches[0].clientY - rect.top) * scaleY;
    } else {
      x = ((e as React.MouseEvent).clientX - rect.left) * scaleX;
      y = ((e as React.MouseEvent).clientY - rect.top) * scaleY;
    }
    return { x, y };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (e.cancelable) e.preventDefault();
    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (e.cancelable) e.preventDefault();
    if (!isDrawing) return;
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (e.cancelable) e.preventDefault();
    if (isDrawing) {
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.closePath();
      }
      setIsDrawing(false);
      updateBlob();
    }
  };

  const updateBlob = () => {
    if (canvasRef.current) {
      canvasRef.current.toBlob((blob) => {
        onSave(blob);
      }, "image/png");
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      onSave(null);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div 
        className="w-full max-w-[400px] border-2 border-dashed border-border rounded-lg overflow-hidden bg-white hover:border-teal transition-colors"
        style={{ touchAction: "none" }}
      >
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="w-full h-auto cursor-crosshair bg-transparent"
          style={{ display: "block" }}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
      </div>
      <div className="flex justify-between w-full max-w-[400px]">
        <p className="text-xs text-text-muted mt-2">Gambar tanda tangan Anda di atas.</p>
        <Button type="button" variant="ghost" size="sm" onClick={clear} className="text-text-muted flex items-center gap-1.5 hover:text-danger hover:bg-danger/10">
          <Eraser size={14} />
          Bersihkan
        </Button>
      </div>
    </div>
  );
}
