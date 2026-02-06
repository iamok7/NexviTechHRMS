// src/Components/FaceAttendance.jsx
import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FiCamera,
    FiRefreshCw,
    FiCheck,
    FiX,
    FiAlertCircle,
    FiLogIn,
    FiLogOut,
} from "react-icons/fi";
import Api from "../Api";

const FaceAttendance = ({ onSuccess, onCancel }) => {
    const [step, setStep] = useState("camera"); // camera, preview, submitting, success, error
    const [direction, setDirection] = useState("in"); // in or out
    const [capturedImage, setCapturedImage] = useState(null);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);
    const [cameraError, setCameraError] = useState(false);

    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const canvasRef = useRef(null);

    // Start camera on mount
    useEffect(() => {
        startCamera();
        return () => stopCamera();
    }, []);

    const startCamera = async () => {
        try {
            setCameraError(false);
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user", width: 640, height: 480 }
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Camera error:", err);
            setCameraError(true);
            setError("Unable to access camera. Please allow camera permissions.");
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    };

    const capturePhoto = useCallback(() => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
            setCapturedImage(blob);
            setStep("preview");
        }, "image/jpeg", 0.92);
    }, []);

    const retakePhoto = () => {
        setCapturedImage(null);
        setStep("camera");
        setError("");
        startCamera();
    };

    const submitAttendance = async () => {
        if (!capturedImage) {
            setError("No image captured");
            return;
        }

        setStep("submitting");
        setError("");

        try {
            const formData = new FormData();
            formData.append("direction", direction);
            formData.append("image", capturedImage, "selfie.jpg");

            // Try to get location
            try {
                const position = await new Promise((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
                });
                formData.append("lat", position.coords.latitude);
                formData.append("lon", position.coords.longitude);
            } catch {
                // Location not available, continue without it
            }

            const response = await Api.post("/api/v1/attendance/self-punches/face", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            if (response.data.success) {
                setResult(response.data.data);
                setStep("success");
                stopCamera();
                if (onSuccess) {
                    setTimeout(() => onSuccess(response.data.data), 2000);
                }
            } else {
                setError(response.data.error?.message || "Failed to mark attendance");
                setStep("error");
            }
        } catch (err) {
            console.error("Submit error:", err);
            const msg = err.response?.data?.error?.message || err.message || "Failed to submit";
            setError(msg);
            setStep("error");
        }
    };

    return (
        <div className="flex flex-col items-center">
            {/* Direction Toggle */}
            <div className="flex gap-2 mb-6">
                <button
                    onClick={() => setDirection("in")}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${direction === "in"
                        ? "bg-green-500/20 text-green-400 border border-green-500/30"
                        : "bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10"
                        }`}
                >
                    <FiLogIn size={20} />
                    Punch IN
                </button>
                <button
                    onClick={() => setDirection("out")}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${direction === "out"
                        ? "bg-red-500/20 text-red-400 border border-red-500/30"
                        : "bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10"
                        }`}
                >
                    <FiLogOut size={20} />
                    Punch OUT
                </button>
            </div>

            {/* Camera / Preview Area */}
            <div className="relative w-full max-w-md aspect-[4/3] rounded-2xl overflow-hidden bg-gray-900 border border-white/10">
                {/* Camera View */}
                {step === "camera" && (
                    <>
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover"
                        />
                        {cameraError && (
                            <div className="absolute inset-0 flex items-center justify-center bg-gray-900/90">
                                <div className="text-center p-4">
                                    <FiAlertCircle className="mx-auto text-red-400 mb-2" size={48} />
                                    <p className="text-gray-300">Camera not available</p>
                                </div>
                            </div>
                        )}
                        {/* Face Guide Overlay */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="w-48 h-60 border-2 border-dashed border-white/30 rounded-full" />
                        </div>
                    </>
                )}

                {/* Preview */}
                {(step === "preview" || step === "submitting") && capturedImage && (
                    <img
                        src={URL.createObjectURL(capturedImage)}
                        alt="Captured"
                        className="w-full h-full object-cover"
                    />
                )}

                {/* Success View */}
                {step === "success" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-green-500/30 to-green-600/20">
                        <motion.div
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="text-center p-6"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.2 }}
                                className="w-20 h-20 mx-auto rounded-full bg-green-500 flex items-center justify-center mb-4 shadow-lg shadow-green-500/50"
                            >
                                <FiCheck className="text-white" size={40} />
                            </motion.div>
                            <p className="text-white text-xl font-bold mb-2">Face Verified ✓</p>
                            <p className="text-green-200 text-lg font-semibold">
                                {result?.employee_name || "Employee"}
                            </p>
                            <div className="mt-4 space-y-2 text-sm">
                                <p className="text-gray-200">
                                    {result?.direction === "in" ? "🟢 Punch IN" : "🔴 Punch OUT"} recorded
                                </p>
                                <p className="text-gray-300">
                                    Time: {result?.ts ? new Date(result.ts).toLocaleTimeString() : "--"}
                                </p>
                                {result?.similarity_score && (
                                    <p className="text-green-300">
                                        Match Score: {Math.round(result.similarity_score * 100)}%
                                    </p>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}

                {/* Error View */}
                {step === "error" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-red-500/20">
                        <div className="text-center p-4">
                            <FiAlertCircle className="mx-auto text-red-400 mb-2" size={48} />
                            <p className="text-white text-lg font-semibold">Verification Failed</p>
                            <p className="text-gray-300 mt-2 text-sm">{error}</p>
                        </div>
                    </div>
                )}

                {/* Submitting Overlay */}
                {step === "submitting" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
                            <p className="text-white">Verifying face...</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Hidden canvas for capture */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Action Buttons */}
            <div className="flex gap-3 mt-6">
                {step === "camera" && (
                    <>
                        <button
                            onClick={onCancel}
                            className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-gray-400 hover:bg-white/10 transition-all"
                        >
                            Cancel
                        </button>
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={capturePhoto}
                            disabled={cameraError}
                            className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-medium shadow-lg shadow-blue-500/25 hover:from-blue-600 hover:to-indigo-700 transition-all disabled:opacity-50"
                        >
                            <FiCamera size={20} />
                            Capture
                        </motion.button>
                    </>
                )}

                {step === "preview" && (
                    <>
                        <button
                            onClick={retakePhoto}
                            className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-gray-400 hover:bg-white/10 transition-all"
                        >
                            <FiRefreshCw size={18} />
                            Retake
                        </button>
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={submitAttendance}
                            className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-medium shadow-lg shadow-green-500/25 hover:from-green-600 hover:to-emerald-700 transition-all"
                        >
                            <FiCheck size={20} />
                            Submit
                        </motion.button>
                    </>
                )}

                {step === "error" && (
                    <>
                        <button
                            onClick={onCancel}
                            className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-gray-400 hover:bg-white/10 transition-all"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={retakePhoto}
                            className="flex items-center gap-2 px-6 py-3 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl hover:bg-blue-500/30 transition-all"
                        >
                            <FiRefreshCw size={18} />
                            Try Again
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default FaceAttendance;
