'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, AlertCircle, X, RefreshCw, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

type BarcodeDetectorType = new (options?: { formats: string[] }) => {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>;
};

interface WindowWithBarcodeDetector extends Window {
  BarcodeDetector?: BarcodeDetectorType;
}

interface CameraQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (code: string) => void;
}

// Regex to extract Trce Public Code (TR-XXXXXXXX) from raw text or URLs like /g/TR-XXXXXXXX
const TRCE_CODE_REGEX = /TR-[0-9A-Z]{8}/i;

export function CameraQrScannerModal({
  isOpen,
  onClose,
  onScanSuccess,
}: CameraQrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const stopCamera = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  const startCamera = async () => {
    setErrorMessage(null);
    setHasCameraPermission(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHasCameraPermission(false);
      setErrorMessage('Peramban Anda tidak mendukung akses kamera perangkat.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setHasCameraPermission(true);
      setIsScanning(true);
      startDetectionLoop();
    } catch (err: unknown) {
      setHasCameraPermission(false);
      const errName = err instanceof Error ? err.name : String(err);
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setErrorMessage(
          'Izin kamera ditolak. Silakan izinkan akses kamera di pengaturan peramban Anda.',
        );
      } else {
        setErrorMessage(
          'Gagal menghubungkan kamera perangkat: ' +
            (err instanceof Error ? err.message : String(err)),
        );
      }
    }
  };

  const handleDetectedCode = (rawText: string) => {
    const match = rawText.match(TRCE_CODE_REGEX);
    if (match && match[0]) {
      const extractedCode = match[0].toUpperCase();
      // Optional audio / haptic feedback
      if (typeof window !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(100);
        } catch {
          // Ignore
        }
      }
      stopCamera();
      onScanSuccess(extractedCode);
      onClose();
    }
  };

  const startDetectionLoop = () => {
    // Check if BarcodeDetector is available in window
    const BarcodeDetector = (window as WindowWithBarcodeDetector).BarcodeDetector;

    if (!BarcodeDetector) {
      // If BarcodeDetector not supported, keep camera on for preview & prompt file or manual
      return;
    }

    try {
      const detector = new BarcodeDetector({ formats: ['qr_code'] });

      const scanFrame = async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) {
          animFrameRef.current = requestAnimationFrame(scanFrame);
          return;
        }

        try {
          const barcodes = await detector.detect(videoRef.current);
          if (barcodes.length > 0 && barcodes[0]?.rawValue) {
            handleDetectedCode(barcodes[0].rawValue);
            return;
          }
        } catch {
          // Frame error, continue
        }

        animFrameRef.current = requestAnimationFrame(scanFrame);
      };

      animFrameRef.current = requestAnimationFrame(scanFrame);
    } catch {
      // Detector initialization error
    }
  };

  // Fallback: decode QR from uploaded/selected image using BarcodeDetector
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const BarcodeDetector = (window as WindowWithBarcodeDetector).BarcodeDetector;

    if (!BarcodeDetector) {
      setErrorMessage(
        'Fitur pemindaian otomatis foto QR membutuhkan peramban modern (Chrome/Edge).',
      );
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const detector = new BarcodeDetector({ formats: ['qr_code'] });
      const barcodes = await detector.detect(bitmap);
      if (barcodes.length > 0 && barcodes[0]?.rawValue) {
        handleDetectedCode(barcodes[0].rawValue);
      } else {
        setErrorMessage(
          'QR code tidak terdeteksi pada gambar yang diunggah. Pastikan gambar jelas dan fokus.',
        );
      }
    } catch (err) {
      setErrorMessage(
        'Gagal memproses gambar QR: ' + (err instanceof Error ? err.message : String(err)),
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/75 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-modal-title"
    >
      <div className="trce-glass rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#0F766E]/20 trce-glass-subtle">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#E3F3F0] text-[#061716] flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 id="camera-modal-title" className="text-sm font-bold text-[#061716]">
                Pindai Hangtag QR Pakaian
              </h3>
              <p className="text-xs text-[#3D5451]">
                Arahkan kamera ke kode QR pada kartu gantung pakaian
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#3D5451] hover:text-[#061716] hover:bg-white/60 transition-colors cursor-pointer"
            aria-label="Tutup kamera"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Viewfinder Area */}
        <div className="relative bg-black aspect-4/3 flex items-center justify-center overflow-hidden">
          <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
          <canvas ref={canvasRef} className="hidden" />

          {/* Viewfinder Target Overlay */}
          {hasCameraPermission && isScanning && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-56 h-56 border-2 border-[#FF7A4D]/90 rounded-2xl relative shadow-[0_0_0_9999px_rgba(6,23,22,0.52)]">
                {/* Corner Accents */}
                <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-[#0F766E]/35 rounded-tl-xl" />
                <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-[#0F766E]/35 rounded-tr-xl" />
                <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-[#0F766E]/35 rounded-bl-xl" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-[#0F766E]/35 rounded-br-xl" />

                {/* Animated laser scan line */}
                <div className="w-full h-0.5 bg-[#FF7A4D] shadow-[0_0_8px_#FF7A4D] animate-pulse" />
              </div>
            </div>
          )}

          {/* Permission / Status Overlay */}
          {hasCameraPermission === false && (
            <div className="p-6 text-center text-white space-y-3 z-10">
              <AlertCircle className="w-10 h-10 text-[#FF7A4D] mx-auto" />
              <p className="text-xs font-semibold leading-relaxed max-w-xs mx-auto">
                {errorMessage || 'Akses kamera tidak dapat diaktifkan.'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={startCamera}
                className="gap-1.5 text-xs bg-white/10 hover:bg-white/20 border-white/20 text-white rounded-xl"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Coba Lagi
              </Button>
            </div>
          )}
        </div>

        {/* Modal Footer & Image Upload Fallback */}
        <div className="p-4 trce-glass-subtle border-t border-[#0F766E]/20 space-y-3">
          {errorMessage && hasCameraPermission !== false && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 text-[#061716] hover:bg-white font-semibold cursor-pointer py-1.5 px-3 rounded-xl bg-white/70 border border-[#0F766E]/30 transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Foto QR</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleImageUpload}
              />
            </label>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl"
            >
              Tutup
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
