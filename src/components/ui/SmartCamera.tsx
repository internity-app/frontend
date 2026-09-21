"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { Loader2, Camera, CheckCircle2, AlertCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import { toast } from "@/lib/toast";

interface SmartCameraProps {
  onCapture: (file: File, location: { lat: number; lng: number }) => void;
  isLoading?: boolean;
  buttonText?: string;
  autoCapture?: boolean;
}

export default function SmartCamera({ onCapture, isLoading = false, buttonText = "Ambil Foto & Absen", autoCapture = false }: SmartCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [faceLandmarker, setFaceLandmarker] = useState<FaceLandmarker | null>(null);
  const [hasBlinked, setHasBlinked] = useState(false);
  const [isTooManyFaces, setIsTooManyFaces] = useState(false);
  const [isNoFace, setIsNoFace] = useState(true);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string>("");
  const [isMotionValid, setIsMotionValid] = useState(false);
  const [accuracyError, setAccuracyError] = useState<string>("");
  const [cameraError, setCameraError] = useState<string>("");

  useEffect(() => {
    let active = true;
    
    const init = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );
        const landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU"
          },
          outputFaceBlendshapes: true,
          runningMode: "VIDEO",
          numFaces: 2
        });
        
        if (active) {
          setFaceLandmarker(landmarker);
          setIsModelLoaded(true);
        }
      } catch (err) {
        console.error("Failed to initialize FaceLandmarker:", err);
      }
    };
    
    init();
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          if (pos.coords.accuracy === 0) {
            setAccuracyError("Lokasi tiruan/Emulator terdeteksi.");
          } else {
            setAccuracyError("");
          }
        },
        () => setLocationError("Akses lokasi ditolak. Aktifkan GPS Anda."),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setTimeout(() => setLocationError("Browser Anda tidak mendukung Geolocation."), 0);
    }

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );

    if (!isMobileDevice) {
      setTimeout(() => {
        setIsMotionValid(true);
      }, 0);
      return;
    }

    const samples: number[] = [];

    const handleDeviceMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (acc) {
        const x = acc.x || 0;
        const y = acc.y || 0;
        const z = acc.z || 0;
        
        const magnitude = Math.sqrt(x * x + y * y + z * z);
        samples.push(magnitude);

        if (samples.length > 40) {
          samples.shift();
        }

        if (samples.length >= 20) {
          const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
          const variance = samples.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / samples.length;
          const stdDev = Math.sqrt(variance);

          if (stdDev > 0.02) {
            setIsMotionValid(true);
          }
        }
      }
    };

    const requestMotionPermission = async () => {
      try {
        const DeviceMotionReq = (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
        if (typeof DeviceMotionReq === "function") {
          const permissionState = await DeviceMotionReq();
          if (permissionState === "granted") {
            window.addEventListener("devicemotion", handleDeviceMotion);
          } else {
            setLocationError("Izin sensor gerak ditolak. Aktifkan sensor gerak.");
          }
        } else if (typeof window !== "undefined" && "DeviceMotionEvent" in window) {
          window.addEventListener("devicemotion", handleDeviceMotion);
        } else {
          setIsMotionValid(true);
        }
      } catch {
        setIsMotionValid(true);
      }
    };

    requestMotionPermission();

    return () => {
      window.removeEventListener("devicemotion", handleDeviceMotion);
    };
  }, []);

  useEffect(() => {
    const videoNode = videoRef.current;
    if (isModelLoaded && videoNode) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setTimeout(() => setCameraError("Kamera tidak dapat diakses (Butuh koneksi HTTPS / localhost)."), 0);
        return;
      }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false })
        .then((stream) => {
          if (videoNode) {
            videoNode.srcObject = stream;
            videoNode.play();
            setCameraError("");
          }
        })
        .catch((err) => {
          console.error("Camera access denied:", err);
          setCameraError("Akses kamera ditolak. Izinkan akses kamera pada browser Anda.");
        });
    }
    
    return () => {
      if (videoNode && videoNode.srcObject) {
        const stream = videoNode.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isModelLoaded]);

  useEffect(() => {
    let animationFrameId: number;
    let lastVideoTime = -1;

    const renderLoop = async () => {
      if (videoRef.current && faceLandmarker && videoRef.current.readyState >= 2) {
        const video = videoRef.current;
        const startTimeMs = performance.now();
        
        if (lastVideoTime !== video.currentTime) {
          lastVideoTime = video.currentTime;
          
          const result = faceLandmarker.detectForVideo(video, startTimeMs);
          
          if (result.faceBlendshapes && result.faceBlendshapes.length > 0) {
            setIsNoFace(false);
            
            if (result.faceBlendshapes.length > 1) {
              setIsTooManyFaces(true);
              setHasBlinked(false);
            } else {
              setIsTooManyFaces(false);
              
              const blendshapes = result.faceBlendshapes[0].categories;
              const leftEye = blendshapes.find(b => b.categoryName === "eyeBlinkLeft")?.score || 0;
              const rightEye = blendshapes.find(b => b.categoryName === "eyeBlinkRight")?.score || 0;
              
              if (leftEye > 0.6 && rightEye > 0.6) {
                setHasBlinked(true);
              }
            }
          } else {
            setIsNoFace(true);
            setIsTooManyFaces(false);
            setHasBlinked(false);
          }
        }
      }
      animationFrameId = requestAnimationFrame(renderLoop);
    };
    
    if (isModelLoaded) {
      renderLoop();
    }
    
    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [faceLandmarker, isModelLoaded]);

  const handleCapture = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !location) return;
    
    const isReadyToCapture = isModelLoaded && !isNoFace && !isTooManyFaces && hasBlinked && location && !isLoading && isMotionValid && !accuracyError;

    if (!isReadyToCapture) {
      if (isNoFace) {
        toast.warning("Wajah tidak terdeteksi di kamera", "Peringatan");
        return;
      }
      if (isTooManyFaces) {
        toast.warning("Terdeteksi lebih dari 1 wajah", "Peringatan");
        return;
      }
      if (!hasBlinked) {
        toast.warning("Mohon berkedip terlebih dahulu untuk verifikasi", "Liveness Check");
        return;
      }
      if (!isMotionValid) {
        toast.warning("Goyangkan/gerakkan HP Anda sedikit untuk memverifikasi getaran fisik", "Sensor Gerak");
        return;
      }
      if (accuracyError) {
        toast.warning(accuracyError, "Akurasi GPS");
        return;
      }
      return;
    }
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    // Membalikkan (mirror) canvas secara horizontal agar hasil tangkapan 
    // sama dengan yang dilihat pengguna di layar (karena video preview di-mirror)
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `attendance_${Date.now()}.jpg`, { type: "image/jpeg" });
        onCapture(file, location);
      }
    }, "image/jpeg", 0.8);
  }, [isModelLoaded, isNoFace, isTooManyFaces, hasBlinked, location, isLoading, onCapture, isMotionValid, accuracyError]);

  const isReadyToCapture = isModelLoaded && !isNoFace && !isTooManyFaces && hasBlinked && location && !isLoading && isMotionValid && !accuracyError;

  const hasAutoCaptured = useRef(false);

  const [isCountingDown, setIsCountingDown] = useState(false);

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (autoCapture && isReadyToCapture && !hasAutoCaptured.current) {
      setIsCountingDown(true);
      timeout = setTimeout(() => {
        hasAutoCaptured.current = true;
        handleCapture();
        setIsCountingDown(false);
      }, 2000);
    } else {
      setIsCountingDown(false);
    }
    return () => clearTimeout(timeout);
  }, [autoCapture, isReadyToCapture, handleCapture]);

  return (
    <div className="flex flex-col items-center gap-4 w-full h-full">
      <div className="relative w-full h-full flex-1 bg-slate-900 rounded-lg overflow-hidden shadow-lg border-2 border-slate-800">
        {!isModelLoaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 bg-slate-900 z-10">
            <Loader2 className="animate-spin mb-2" size={32} />
            <span className="text-sm">Memuat Model AI Wajah...</span>
          </div>
        )}
        
        <video 
          ref={videoRef} 
          className="absolute inset-0 w-full h-full object-cover mirror-x"
          playsInline 
          muted 
        />
        <canvas ref={canvasRef} className="hidden" />
        
        {isModelLoaded && (
          <div className="absolute inset-x-0 top-4 flex flex-col items-center gap-2 z-20">
            {cameraError ? (
              <div className="bg-red-500/90 text-white px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 shadow-md">
                <AlertCircle size={14} /> {cameraError}
              </div>
            ) : locationError ? (
              <div className="bg-red-500/90 text-white px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 shadow-md">
                <AlertCircle size={14} /> {locationError}
              </div>
            ) : accuracyError ? (
              <div className="bg-red-500/90 text-white px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 shadow-md">
                <AlertCircle size={14} /> {accuracyError}
              </div>
            ) : !location ? (
              <div className="bg-amber-500/90 text-white px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 shadow-md">
                <Loader2 size={14} className="animate-spin" /> Mencari Lokasi GPS...
              </div>
            ) : null}

            {!cameraError && (
              isNoFace ? (
                <div className="bg-slate-800/80 text-white px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur-sm">
                  Arahkan wajah ke kamera
                </div>
              ) : isTooManyFaces ? (
                <div className="bg-red-500/90 text-white px-3 py-1.5 rounded-full text-xs font-medium shadow-md">
                  Terdeteksi lebih dari 1 wajah!
                </div>
              ) : !hasBlinked ? (
                <div className="bg-blue-700/90 text-white px-3 py-1.5 rounded-full text-xs font-medium shadow-md animate-pulse">
                  Silakan KEDIPKAN mata Anda
                </div>
              ) : (
                <div className="bg-emerald-500/90 text-white px-3 py-1.5 rounded-full text-xs font-medium shadow-md flex items-center gap-1">
                  {isCountingDown ? (
                    <><Loader2 size={14} className="animate-spin" /> Mengambil Foto (Tahan 2 Detik)...</>
                  ) : (
                    <><CheckCircle2 size={14} /> Wajah Terverifikasi</>
                  )}
                </div>
              )
            )}
          </div>
        )}
        
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="w-72 h-72 max-w-[70vw] max-h-[70vh] border-4 border-dashed rounded-full transition-colors duration-300"
                style={{ 
                  borderColor: hasBlinked && !isTooManyFaces ? 'rgba(16, 185, 129, 0.6)' : 
                                isTooManyFaces ? 'rgba(239, 68, 68, 0.6)' : 
                                'rgba(255, 255, 255, 0.3)' 
                }}>
          </div>
        </div>
      </div>
      
      {!autoCapture && (
        <Button 
          onClick={handleCapture} 
          disabled={isLoading}
          className="w-full h-14 text-base rounded-lg transition-all duration-300 flex items-center justify-center gap-2 bg-navy-internity hover:bg-navy-internity/90 text-white shadow-md hover:shadow-lg"
        >
          {isLoading ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <Camera size={20} />
          )}
          {isLoading ? "Memproses..." : buttonText}
        </Button>
      )}
      
      <style dangerouslySetInnerHTML={{__html: `
        .mirror-x { transform: scaleX(-1); }
      `}} />
    </div>
  );
}

