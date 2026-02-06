// src/components/FaceAttendanceModal.jsx
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiCamera, FiMapPin, FiX, FiCheck, FiUpload } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { markAttendance } from "../../features/userSlice";
import Api from "../../Api";

const FaceAttendanceModal = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1); // 1: Welcome, 2: Camera, 3: Preview, 4: Success
  const [cameraStream, setCameraStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  // Check if modal should be shown (only for employees who haven't marked attendance)
  useEffect(() => {
    const isEmployee = user?.roles?.includes("employee");
    const attendanceNotMarked = !user?.attendanceMarked;

    if (isEmployee && attendanceNotMarked) {
      // Show modal after a small delay for better UX
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [user]);

  // Request location permission and get coordinates
  useEffect(() => {
    if (isOpen && step === 2) {
      getCurrentLocation();
    }
  }, [isOpen, step]);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        // Reverse geocoding to get address (optional)
        fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
        )
          .then((res) => res.json())
          .then((data) => {
            setLocation({
              latitude,
              longitude,
              title: data.locality || data.city || "Unknown Location",
            });
          })
          .catch(() => {
            setLocation({
              latitude,
              longitude,
              title: "Location captured",
            });
          })
          .finally(() => {
            setLoading(false);
          });
      },
      (error) => {
        console.error("Error getting location:", error);
        setError(
          "Unable to access your location. Please enable location services."
        );
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Unable to access camera. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  };

  //   const captureImage = () => {
  //     if (videoRef.current && canvasRef.current) {
  //       const video = videoRef.current;
  //       const canvas = canvasRef.current;
  //       const context = canvas.getContext("2d");

  //       // Set canvas dimensions to match video
  //       canvas.width = video.videoWidth;
  //       canvas.height = video.videoHeight;

  //       // Draw current video frame to canvas
  //       context.drawImage(video, 0, 0, canvas.width, canvas.height);

  //       // Add watermark with location data
  //       addWatermark(context, canvas.width, canvas.height);

  //       // Convert to data URL
  //       const imageDataUrl = canvas.toDataURL("image/jpeg", 0.8);
  //       setCapturedImage(imageDataUrl);
  //       setStep(3); // Move to preview step
  //       stopCamera();
  //     }
  //   };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // add watermark if needed
    addWatermark(ctx, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

    setCapturedImage(dataUrl);
    setStep(3);
    stopCamera();
  };

  const addWatermark = (context, width, height) => {
    const watermarkText = location
      ? `Lat: ${location.latitude.toFixed(
          6
        )}, Lng: ${location.longitude.toFixed(6)} - ${location.title}`
      : "Location not available";

    // Add semi-transparent background for watermark
    context.fillStyle = "rgba(0, 0, 0, 0.7)";
    context.fillRect(10, height - 50, width - 20, 40);

    // Add text
    context.font = "14px Arial";
    context.fillStyle = "white";
    context.textAlign = "left";
    context.fillText(watermarkText, 20, height - 25);

    // Add timestamp
    const timestamp = new Date().toLocaleString();
    context.font = "12px Arial";
    context.fillText(`Captured: ${timestamp}`, 20, height - 10);
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setCapturedImage(e.target.result);
        setStep(3); // Move to preview step
      };
      reader.readAsDataURL(file);
    }
  };

  // Helper: Convert Base64 dataURL → Blob
  const dataURLToBlob = (dataURL) => {
    const arr = dataURL.split(",");
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const bstr = atob(arr[1]);

    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);

    return new Blob([u8arr], { type: mime });
  };

  const submitAttendance = async () => {
    if (!capturedImage) return;

    setLoading(true);
    setError("");

    try {
      // Convert the dataURL → Blob
      const imageBlob = dataURLToBlob(capturedImage);

      const formData = new FormData();
      formData.append("image", imageBlob, "attendance.jpg");
      formData.append("lat", location?.latitude || "");
      formData.append("lng", location?.longitude || "");
      // formData.append("title", location?.title || "");
      formData.append("punch_type", "IN");
      // formData.append("employee_id", user.id);
      formData.append("device_id", user.id);

      // Simple browser-safe logging for debugging
      console.log("📤 Submitting Attendance:");
      for (let [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }
      // Hit your API
      await Api.post("/api/v1/attendance/face/self-punch", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      dispatch(markAttendance());
      setStep(4);
    } catch (err) {
      console.error("Attendance submit error:", err);
      setError("Failed to submit attendance. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  //   const submitAttendance = async () => {
  //     if (!capturedImage) return;

  //     setLoading(true);
  //     setError("");

  //     try {
  //       // Convert data URL to blob
  //       const response = await fetch(capturedImage);
  //       const blob = await response.blob();

  //       // Create form data for API
  //       const formData = new FormData();
  //       formData.append("image", blob, "attendance.jpg");
  //       formData.append("latitude", location?.latitude || "");
  //       formData.append("longitude", location?.longitude || "");
  //       formData.append("title", location?.title || "");
  //       formData.append("employee_id", user.id);

  //       // ✅ Proper logging
  //       console.log("📤 FormData Content:");
  //       formData._parts.forEach(([key, value]) => {
  //         console.log(key, "=>", value);
  //       });
  //       return;
  //       // Replace with your actual API endpoint
  //       await Api.post("/api/v1/attendance/face-scan", formData, {
  //         headers: {
  //           "Content-Type": "multipart/form-data",
  //         },
  //       });

  //       // Mark attendance in Redux
  //       dispatch(markAttendance());
  //       setStep(4); // Success step
  //     } catch (err) {
  //       console.error("Error submitting attendance:", err);
  //       setError("Failed to submit attendance. Please try again.");
  //     } finally {
  //       setLoading(false);
  //     }
  //   };

  const handleSkip = () => {
    // Mark attendance as done without face scan
    dispatch(markAttendance());
    setIsOpen(false);
  };

  const handleClose = () => {
    setIsOpen(false);
    stopCamera();
  };

  const resetModal = () => {
    setStep(1);
    setCapturedImage(null);
    setLocation(null);
    setError("");
    stopCamera();
  };

  // Don't render if user is not employee or already marked attendance
  if (!user?.roles?.includes("employee") || user?.attendanceMarked) {
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0009] bg-opacity-50 z-50"
            onClick={handleClose}
          />

          {/* Modal - Desktop (Center) / Mobile (Bottom Sheet) */}
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.9,
              y:
                typeof window !== "undefined" && window.innerWidth < 768
                  ? 100
                  : 0,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              scale: 0.9,
              y:
                typeof window !== "undefined" && window.innerWidth < 768
                  ? 100
                  : 0,
            }}
            className={`
              fixed z-50 bg-white dark:bg-gray-800 rounded-2xl shadow-xl
              mx-4 max-w-md w-full
              ${
                typeof window !== "undefined" && window.innerWidth < 768
                  ? "bottom-2 left-1/2 transform -translate-x-1/2"
                  : "top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
              }
            `}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {step === 1 && "Mark Your Attendance"}
                {step === 2 && "Take Photo"}
                {step === 3 && "Preview Photo"}
                {step === 4 && "Attendance Marked"}
              </h2>
              <button
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-2xl transition-colors"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {error && (
                <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-2xl text-sm">
                  {error}
                </div>
              )}

              {/* Step 1: Welcome */}
              {step === 1 && (
                <div className="text-center space-y-6">
                  <div className="w-20 h-20 mx-auto bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                    <FiCamera className="w-10 h-10 text-blue-600 dark:text-blue-400" />
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      Welcome to Face Attendance
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      Mark your attendance with a quick photo and location
                      verification for accurate tracking.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <button
                      onClick={() => {
                        setStep(2);
                        startCamera();
                      }}
                      className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl font-medium transition-colors flex items-center justify-center space-x-2"
                    >
                      <FiCamera className="w-5 h-5" />
                      <span>Mark My Attendance</span>
                    </button>

                    <button
                      onClick={handleSkip}
                      className="w-full py-3 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-2xl font-medium transition-colors"
                    >
                      I've already marked attendance today
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Camera */}
              {step === 2 && (
                <div className="space-y-4">
                  {/* Location Status */}
                  <div className="flex items-center space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                    <FiMapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                        Location Services
                      </p>
                      <p className="text-xs text-blue-600 dark:text-blue-400">
                        {loading
                          ? "Getting your location..."
                          : location
                          ? `Located: ${location.title}`
                          : "Waiting for location..."}
                      </p>
                    </div>
                  </div>

                  {/* Camera Feed */}
                  <div className="relative bg-black rounded-2xl overflow-hidden">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-64 object-cover"
                    />
                    <div className="absolute inset-0 border-2 border-white border-opacity-50 rounded-2xl pointer-events-none" />

                    {/* Capture button */}
                    <button
                      onClick={captureImage}
                      disabled={loading || !location}
                      className="absolute bottom-4 left-1/2 transform -translate-x-1/2 w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <div className="w-14 h-14 bg-white border-2 border-gray-300 rounded-full flex items-center justify-center">
                        <FiCamera className="w-6 h-6 text-gray-700" />
                      </div>
                    </button>
                  </div>

                  {/* Upload alternative */}
                  {/* <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors flex items-center justify-center space-x-2"
                  >
                    <FiUpload className="w-4 h-4" />
                    <span>Upload Photo Instead</span>
                  </button>

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  /> */}

                  <canvas ref={canvasRef} className="hidden" />
                </div>
              )}

              {/* Step 3: Preview */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      Photo Preview
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      Review your photo with location watermark
                    </p>
                  </div>

                  <div className="bg-black rounded-2xl overflow-hidden">
                    <img
                      src={capturedImage}
                      alt="Captured attendance"
                      className="w-full h-64 object-contain"
                    />
                  </div>

                  {location && (
                    <div className="flex items-center space-x-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-2xl">
                      <FiMapPin className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <div>
                        <p className="text-sm font-medium text-green-800 dark:text-green-300">
                          Location Captured
                        </p>
                        <p className="text-xs text-green-600 dark:text-green-400">
                          {location.title}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex space-x-3">
                    <button
                      onClick={resetModal}
                      className="flex-1 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-2xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      Retake
                    </button>
                    <button
                      onClick={submitAttendance}
                      disabled={loading}
                      className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-2xl font-medium transition-colors flex items-center justify-center space-x-2"
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <FiCheck className="w-5 h-5" />
                      )}
                      <span>
                        {loading ? "Submitting..." : "Submit Attendance"}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Success */}
              {step === 4 && (
                <div className="text-center space-y-6">
                  <div className="w-20 h-20 mx-auto bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                    <FiCheck className="w-10 h-10 text-green-600 dark:text-green-400" />
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      Attendance Marked Successfully!
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      Your attendance has been recorded with photo and location
                      verification.
                    </p>
                  </div>

                  <button
                    onClick={handleClose}
                    className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl font-medium transition-colors"
                  >
                    Continue to Dashboard
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default FaceAttendanceModal;
