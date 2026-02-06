import React, { useState, useEffect } from "react";
import { FiCheck, FiX, FiUserPlus, FiPhone, FiMail } from "react-icons/fi";
import Api from "../../Api";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import EmployeeForm from "../Employees/EmployeeForm";

const OnboardingRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);

    // Form State
    const [openForm, setOpenForm] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [formDataForEdit, setFormDataForEdit] = useState(null);

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const res = await Api.get("/api/v1/onboarding/pending");
            if (res.data.success) {
                setRequests(res.data.data);
            }
        } catch (error) {
            console.error(error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: error.response?.data?.error?.message || "Failed to fetch requests",
                timer: 3000,
                showConfirmButton: false
            });
        } finally {
            setLoading(false);
        }
    };

    const [openReviewModal, setOpenReviewModal] = useState(false);

    const handleReview = (req) => {
        setSelectedRequest(req);
        setOpenReviewModal(true);
    };

    const handleProceedToRegistration = () => {
        if (!selectedRequest) return;
        setOpenReviewModal(false);
        // Pre-fill employee form data from request
        setFormDataForEdit({
            first_name: selectedRequest.first_name,
            last_name: selectedRequest.last_name,
            email: selectedRequest.email,
            phone: selectedRequest.phone,

            // Map IDs (now available from backend)
            company_id: selectedRequest.company_id || "",
            department_id: selectedRequest.department_id || "",
            designation_id: selectedRequest.designation_id || "",

            // defaults
            employment_type: "fulltime",
            status: "active"
        });
        setOpenForm(true);
    };

    const handleCustomSubmit = async (data) => {
        if (!selectedRequest) return;
        return await Api.post(`/api/v1/onboarding/complete/${selectedRequest.id}`, data);
    };

    const handleFormSuccess = () => {
        setOpenForm(false);
        setSelectedRequest(null);
        setFormDataForEdit(null);
        Swal.fire({
            icon: 'success',
            title: 'Approved & Created',
            text: 'Employee created successfully!',
            timer: 2000,
            showConfirmButton: false
        });
        fetchRequests();
    };

    const handleAction = async (id, action) => {
        // action = 'reject' only here (approve opens form)
        if (action === 'approve') return;

        // REJECT LOGIC
        const result = await Swal.fire({
            title: 'Reject Request?',
            text: "Please provide a reason for rejection:",
            icon: 'warning',
            input: 'text',
            inputPlaceholder: 'Reason for rejection...',
            showCancelButton: true,
            confirmButtonColor: '#EF4444',
            cancelButtonColor: '#CBD5E1',
            confirmButtonText: 'Reject',
        });

        if (!result.isConfirmed) return;

        const reason = result.value;

        try {
            const res = await Api.post(`/api/v1/onboarding/reject/${id}`, { reason });
            if (res.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Rejected',
                    timer: 2000,
                    showConfirmButton: false
                });
                fetchRequests();
            }
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Action Failed',
                text: error.response?.data?.error?.message || "Something went wrong",
            });
        }
    };

    return (
        <div className="p-6 md:p-10 min-h-screen">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-100 rounded-2xl text-indigo-600 shadow-sm">
                        <FiUserPlus size={24} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-slate-800 tracking-tight">Onboarding Requests</h1>
                        <p className="text-slate-500 font-medium mt-1">Review new employee applications</p>
                    </div>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={fetchRequests}
                        className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-colors font-semibold shadow-sm"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                </div>
            ) : requests.length === 0 ? (
                <div className="bg-white/60 backdrop-blur-xl rounded-3xl p-10 text-center border border-white/40 shadow-xl shadow-indigo-100/20">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FiUserPlus size={32} className="text-slate-300" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-700">No Pending Requests</h3>
                    <p className="text-slate-500 mt-2">Great job! You've successfully reviewed all incoming requests.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6">
                    <AnimatePresence>
                        {requests.map((req) => (
                            <motion.div
                                key={req.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-white/50 shadow-lg shadow-indigo-100/10 hover:shadow-indigo-200/20 transition-all group"
                            >
                                <div className="flex flex-col lg:flex-row gap-6 lg:items-center justify-between">
                                    {/* Employee Info */}
                                    <div className="flex items-start gap-5">
                                        <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-md shadow-indigo-200">
                                            {req.first_name[0]}{req.last_name ? req.last_name[0] : ''}
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-slate-800">{req.first_name} {req.last_name}</h3>
                                            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-slate-500 font-medium">
                                                <div className="flex items-center gap-1.5">
                                                    <FiMail className="text-indigo-400" />
                                                    {req.email}
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <FiPhone className="text-indigo-400" />
                                                    {req.phone || "N/A"}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Position Info */}
                                    <div className="flex-1 lg:border-l lg:border-slate-200 lg:pl-6">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Position</p>
                                                <p className="text-slate-700 font-bold">{req.designation || "N/A"}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Department</p>
                                                <p className="text-slate-700 font-bold">{req.department || "N/A"}</p>
                                            </div>
                                            <div className="col-span-2">
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Requested By</p>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                                                        {req.requester_name ? req.requester_name[0] : '?'}
                                                    </div>
                                                    <span className="text-slate-600 font-semibold text-sm">{req.requester_name}</span>
                                                    <span className="text-slate-400 text-xs">• {new Date(req.created_at).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex flex-row lg:flex-col gap-3 lg:w-40">
                                        <button
                                            onClick={() => handleReview(req)}
                                            className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 px-4 rounded-xl font-bold transition-all shadow-md shadow-emerald-200 whitespace-nowrap"
                                        >
                                            <FiCheck /> Review
                                        </button>
                                        <button
                                            onClick={() => handleAction(req.id, "reject")}
                                            className="flex-1 flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 py-2.5 px-4 rounded-xl font-bold transition-all"
                                        >
                                            <FiX /> Reject
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            {/* Review Modal */}
            {openReviewModal && selectedRequest && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-[32px] w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="text-xl font-black text-slate-800">Review Application</h3>
                            <button onClick={() => setOpenReviewModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                                <FiX size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-8">
                            {/* Candidate Info Section */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-bold text-indigo-500 uppercase tracking-widest border-b border-indigo-100 pb-2">Candidate Details</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <DetailBlock label="Full Name" value={`${selectedRequest.first_name} ${selectedRequest.last_name || ''}`} />
                                    <DetailBlock label="Email" value={selectedRequest.email} />
                                    <DetailBlock label="Phone" value={selectedRequest.phone} />
                                    <DetailBlock label="Department" value={selectedRequest.department} />
                                    <DetailBlock label="Designation" value={selectedRequest.designation} />
                                    <DetailBlock label="Requested By" value={selectedRequest.requester_name} />
                                </div>
                            </div>

                            {/* Documents Section */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-bold text-indigo-500 uppercase tracking-widest border-b border-indigo-100 pb-2">Uploaded Documents</h4>
                                {!selectedRequest.documents || selectedRequest.documents.length === 0 ? (
                                    <p className="text-sm text-slate-400 italic">No documents uploaded.</p>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {selectedRequest.documents.map((doc, idx) => (
                                            <a
                                                key={idx}
                                                href={`http://localhost:5000/${doc.file_url}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all group"
                                            >
                                                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-indigo-600 shadow-sm border border-slate-100 group-hover:scale-110 transition-transform">
                                                    <FiCheck /> {/* Simplified icon */}
                                                </div>
                                                <div className="overflow-hidden">
                                                    <p className="text-sm font-bold text-slate-700 truncate">{doc.name}</p>
                                                    <p className="text-xs text-slate-400">Click to view</p>
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                            <button
                                onClick={() => setOpenReviewModal(false)}
                                className="px-5 py-2.5 text-slate-600 font-bold hover:bg-slate-200 rounded-xl transition-colors"
                            >
                                Close
                            </button>
                            <button
                                onClick={handleProceedToRegistration}
                                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-transform transform hover:scale-105 active:scale-95"
                            >
                                Proceed to Registration
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Employee Form Modal */}
            <EmployeeForm
                open={openForm}
                onClose={() => setOpenForm(false)}
                employee={formDataForEdit}
                onSave={handleFormSuccess}
                customSubmit={handleCustomSubmit}
            />
        </div>
    );
};

const DetailBlock = ({ label, value }) => (
    <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</p>
        <p className="text-slate-800 font-bold break-words">{value || "N/A"}</p>
    </div>
);

export default OnboardingRequests;
