import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiUploadCloud, FiDownload, FiFile, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import Api from "../../Api";

const EmployeeImportModal = ({ onClose, onSuccess }) => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: '', errors: [] }

    const handleDownloadTemplate = async () => {
        try {
            const response = await Api.get("/api/v1/emp-import/template", {
                responseType: "blob",
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", "employee_import_template.xlsx");
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error("Error downloading template:", error);
            setStatus({ type: "error", message: "Failed to download template." });
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setStatus(null);
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        setUploading(true);
        setStatus(null);

        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await Api.post("/api/v1/emp-import/upload", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            if (response.data.success) {
                setStatus({
                    type: "success",
                    message: response.data.message,
                    errors: response.data.errors,
                });
                if (onSuccess) onSuccess();
            } else {
                setStatus({ type: "error", message: response.data.message || "Upload failed." });
            }
        } catch (error) {
            console.error("Upload error:", error);
            setStatus({
                type: "error",
                message: error.response?.data?.message || "An unexpected error occurred."
            });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/50"
            >
                {/* Header */}
                <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-orange-50 to-white">
                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                        <FiUploadCloud className="text-[#FF6B4A]" /> Import Employees
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-white hover:shadow-md transition-all text-slate-400 hover:text-slate-600"
                    >
                        <FiX size={20} />
                    </button>
                </div>

                <div className="p-8 space-y-6">
                    {/* Step 1: Download Template */}
                    <div className="bg-blue-50/50 rounded-2xl p-5 border border-blue-100">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                                <FiDownload size={20} />
                            </div>
                            <div className="flex-1">
                                <h4 className="font-bold text-slate-700 mb-1">1. Download Template</h4>
                                <p className="text-sm text-slate-500 mb-3">
                                    Get the Excel template formatted for employee import.
                                </p>
                                <button
                                    onClick={handleDownloadTemplate}
                                    className="px-4 py-2 bg-white border border-blue-200 text-blue-600 rounded-xl text-sm font-bold shadow-sm hover:shadow-md transition-all"
                                >
                                    Download .xlsx
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Step 2: Upload File */}
                    <div className="space-y-3">
                        <h4 className="font-bold text-slate-700">2. Upload Filled Template</h4>
                        <div className="relative group">
                            <input
                                type="file"
                                accept=".xlsx, .xls"
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            />
                            <div className={`
                border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300
                ${file ? "border-[#FF6B4A] bg-orange-50/30" : "border-slate-200 hover:border-[#FF6B4A]/50 hover:bg-slate-50"}
              `}>
                                {file ? (
                                    <div className="flex flex-col items-center gap-2 text-[#FF6B4A]">
                                        <FiFile size={32} />
                                        <span className="font-bold text-slate-700">{file.name}</span>
                                        <span className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB</span>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-2 text-slate-400">
                                        <FiUploadCloud size={32} />
                                        <span className="font-medium text-slate-600">Click to browse or drag file here</span>
                                        <span className="text-xs">Supports .xlsx, .xls</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Feedback Area */}
                    <AnimatePresence>
                        {status && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`p-4 rounded-2xl border flex gap-3 items-start ${status.type === 'success'
                                    ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                                    : 'bg-rose-50 border-rose-100 text-rose-700'
                                    }`}
                            >
                                {status.type === 'success' ? <FiCheckCircle className="mt-1 shrink-0" /> : <FiAlertCircle className="mt-1 shrink-0" />}
                                <div className="flex-1">
                                    <p className="font-bold text-sm">{status.message}</p>
                                    {status.errors && status.errors.length > 0 && (
                                        <div className="mt-2 text-xs bg-white/50 p-2 rounded-lg max-h-32 overflow-y-auto">
                                            <p className="font-bold mb-1">Warnings/Errors:</p>
                                            <ul className="list-disc list-inside space-y-1">
                                                {status.errors.map((err, idx) => (
                                                    <li key={idx}>{err}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={!file || uploading}
                        className={`
              px-8 py-2.5 rounded-xl font-bold text-white shadow-lg transition-all
              ${!file || uploading
                                ? "bg-slate-300 cursor-not-allowed shadow-none"
                                : "bg-gradient-to-r from-[#FF6B4A] to-[#FF8A6B] hover:shadow-orange-200 hover:-translate-y-0.5"
                            }
            `}
                    >
                        {uploading ? "Processing..." : "Import Employees"}
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default EmployeeImportModal;
