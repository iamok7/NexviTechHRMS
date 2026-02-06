import { useState, Fragment } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { FiX, FiCheck, FiAlertCircle } from "react-icons/fi";
import attendanceService from "../../services/attendanceService";

const MissedPunchModal = ({ isOpen, onClose, date, employeeId, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [formData, setFormData] = useState({
        req_date: date || new Date().toISOString().split("T")[0],
        in_time: "",
        out_time: "",
        note: "",
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!formData.in_time && !formData.out_time) {
            setError("Please provide at least IN time or OUT time");
            return;
        }

        if (formData.in_time && formData.out_time && formData.in_time >= formData.out_time) {
            setError("OUT time must be after IN time");
            return;
        }

        if (!formData.note.trim()) {
            setError("Please provide a reason");
            return;
        }

        setLoading(true);
        try {
            await attendanceService.createMissedPunchRequest({
                employee_id: employeeId,
                ...formData,
            });
            onSuccess?.();
            onClose();
            // Reset form
            setFormData({
                req_date: new Date().toISOString().split("T")[0],
                in_time: "",
                out_time: "",
                note: "",
            });
        } catch (err) {
            setError(err?.response?.data?.error?.message || "Failed to submit request");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Transition appear show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-50" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm" />
                </Transition.Child>

                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4 text-center">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-[32px] bg-white/80 backdrop-blur-2xl border border-white/60 p-8 text-left align-middle shadow-2xl transition-all">
                                <div className="flex justify-between items-center mb-6">
                                    <Dialog.Title
                                        as="h3"
                                        className="text-2xl font-black text-slate-800"
                                    >
                                        Regularize Attendance
                                    </Dialog.Title>
                                    <button
                                        onClick={onClose}
                                        className="text-slate-400 hover:text-slate-600 transition-colors focus:outline-none bg-slate-100 p-2 rounded-full"
                                    >
                                        <FiX className="h-5 w-5" />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    {error && (
                                        <div className="p-4 rounded-2xl bg-red-50 text-red-600 text-sm font-bold flex items-center border border-red-100">
                                            <FiAlertCircle className="mr-2 text-xl" />
                                            {error}
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                            Date
                                        </label>
                                        <input
                                            type="date"
                                            value={formData.req_date}
                                            onChange={(e) =>
                                                setFormData({ ...formData, req_date: e.target.value })
                                            }
                                            className="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl text-slate-700 font-bold focus:outline-none focus:border-[#FF6B4A] focus:ring-4 focus:ring-[#FF6B4A]/10 transition-all"
                                            required
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                                In Time
                                            </label>
                                            <input
                                                type="time"
                                                value={formData.in_time}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, in_time: e.target.value })
                                                }
                                                className="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl text-slate-700 font-bold focus:outline-none focus:border-[#FF6B4A] focus:ring-4 focus:ring-[#FF6B4A]/10 transition-all"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                                Out Time
                                            </label>
                                            <input
                                                type="time"
                                                value={formData.out_time}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, out_time: e.target.value })
                                                }
                                                className="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl text-slate-700 font-bold focus:outline-none focus:border-[#FF6B4A] focus:ring-4 focus:ring-[#FF6B4A]/10 transition-all"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                            Reason
                                        </label>
                                        <textarea
                                            value={formData.note}
                                            onChange={(e) =>
                                                setFormData({ ...formData, note: e.target.value })
                                            }
                                            rows={3}
                                            className="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none focus:border-[#FF6B4A] focus:ring-4 focus:ring-[#FF6B4A]/10 transition-all resize-none"
                                            placeholder="Why is this punch missing?"
                                            required
                                        />
                                    </div>

                                    <div className="mt-8 flex justify-end space-x-3">
                                        <button
                                            type="button"
                                            onClick={onClose}
                                            className="px-6 py-3 text-sm font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors focus:outline-none"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="px-6 py-3 text-sm font-bold text-white bg-[#FF6B4A] hover:bg-[#FF6B4A]/90 rounded-xl shadow-lg shadow-orange-200/50 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-all transform hover:-translate-y-0.5"
                                        >
                                            {loading ? (
                                                <>
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                                    Submitting...
                                                </>
                                            ) : (
                                                <>
                                                    <FiCheck className="mr-2" />
                                                    Submit Request
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
};

export default MissedPunchModal;
