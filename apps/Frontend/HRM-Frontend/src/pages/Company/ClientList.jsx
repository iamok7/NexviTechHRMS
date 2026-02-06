import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiMapPin, FiBriefcase, FiXCircle, FiLayers } from "react-icons/fi";
import Api from "../../Api";
import { motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";

const ClientList = () => {
    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    // Modal state for Create/Edit
    const [showModal, setShowModal] = useState(false);
    const [editingClient, setEditingClient] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        code: "",
        address: "",
        is_active: true
    });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        fetchClients();
    }, []);

    const fetchClients = async () => {
        try {
            setLoading(true);
            const response = await Api.get("/api/v1/clients");
            if (response.data.success) {
                setClients(response.data.data || []);
            }
        } catch (error) {
            console.error("Error fetching clients:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (client = null) => {
        if (client) {
            setEditingClient(client);
            setFormData({
                name: client.name,
                code: client.code || "",
                address: client.address || "",
                is_active: client.is_active
            });
        } else {
            setEditingClient(null);
            setFormData({
                name: "",
                code: "",
                address: "",
                is_active: true
            });
        }
        setErrors({});
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingClient(null);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});

        // Basic validation
        if (!formData.name.trim()) {
            setErrors({ name: "Client Name is required" });
            return;
        }

        try {
            let response;
            if (editingClient) {
                // Update
                response = await Api.put(`/api/v1/clients/${editingClient.id}`, formData);
            } else {
                // Create
                response = await Api.post("/api/v1/clients", formData);
            }

            if (response.data.success) {
                fetchClients();
                handleCloseModal();
                Swal.fire({
                    icon: 'success',
                    title: 'Success!',
                    text: `Client ${editingClient ? 'updated' : 'created'} successfully`,
                    confirmButtonColor: '#ff6b4a'
                });
            }
        } catch (error) {
            console.error("Error saving client:", error);
            Swal.fire({
                icon: 'error',
                title: 'Oops...',
                text: error.response?.data?.error?.message || "Failed to save client",
                confirmButtonColor: '#ff6b4a'
            });
        }
    };

    const handleDelete = async (id) => {
        Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ff6b4a',
            cancelButtonColor: '#94a3b8',
            confirmButtonText: 'Yes, delete it!'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    await Api.delete(`/api/v1/clients/${id}`);
                    fetchClients();
                    Swal.fire({
                        title: 'Deleted!',
                        text: 'Client has been deleted.',
                        icon: 'success',
                        confirmButtonColor: '#ff6b4a'
                    });
                } catch (error) {
                    console.error("Error deleting client:", error);
                    Swal.fire({
                        title: 'Error!',
                        text: 'Failed to delete client.',
                        icon: 'error',
                        confirmButtonColor: '#ff6b4a'
                    });
                }
            }
        });
    };

    const filteredClients = clients.filter(client =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (client.code && client.code.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        // Global Container
        <div className="min-h-screen p-4 md:p-8 font-sans text-slate-800">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-6 animate-fade-in-up">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-2 text-slate-900">
                            Client Management
                        </h1>
                        <p className="text-slate-500 text-sm md:text-base font-medium flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-[#ff6b4a] shadow-[0_0_8px_#ff6b4a]"></span>
                            Manage work sites and branch locations
                        </p>
                    </div>

                    <div className="flex items-center gap-4 w-full md:w-auto">
                        {/* Search Pill */}
                        <div className="relative group w-full md:w-64">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <FiSearch className="text-slate-400 group-focus-within:text-[#ff6b4a] transition-colors" />
                            </div>
                            <input
                                type="text"
                                placeholder="Search clients..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-white/60 backdrop-blur-md border border-white/40 rounded-full text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]/30 focus:bg-white transition-all shadow-sm hover:shadow-md"
                            />
                        </div>

                        {/* Add Button */}
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleOpenModal()}
                            className="hidden md:flex items-center gap-2 bg-[#ff6b4a] text-white px-6 py-3 rounded-full font-bold text-sm shadow-[0_4px_14px_rgba(255,107,74,0.3)] hover:shadow-[0_6px_20px_rgba(255,107,74,0.4)] transition-shadow"
                        >
                            <FiPlus className="text-lg" />
                            <span>Add Client</span>
                        </motion.button>

                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleOpenModal()}
                            className="md:hidden p-3 bg-[#ff6b4a] text-white rounded-full shadow-lg"
                        >
                            <FiPlus className="text-xl" />
                        </motion.button>
                    </div>
                </div>

                {/* Content Grid */}
                {loading ? (
                    <div className="flex justify-center items-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#ff6b4a]"></div>
                    </div>
                ) : filteredClients.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-white/40 border border-white/60 rounded-[32px] mt-6">
                        <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mb-4 text-[#ff6b4a]">
                            <FiBriefcase className="text-3xl" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800">No Clients Found</h3>
                        <p className="text-slate-500 mt-2">Try adjusting your search or add a new client.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence>
                            {filteredClients.map((client, index) => (
                                <motion.div
                                    key={client.id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ duration: 0.3, delay: index * 0.05 }}
                                    className="group relative"
                                >
                                    {/* Bento Card */}
                                    <div className="h-full bg-white/70 backdrop-blur-xl border border-white/60 p-6 rounded-[32px] hover:bg-white hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-all duration-300 relative overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex flex-col justify-between">

                                        {/* Hover Gradient */}
                                        <div className="absolute inset-0 bg-gradient-to-br from-orange-50/0 via-transparent to-orange-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                                        <div>
                                            {/* Card Top Row */}
                                            <div className="flex justify-between items-start mb-6 relative z-10">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center text-[#ff6b4a] shadow-sm">
                                                        <FiBriefcase className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-xl font-bold text-slate-800 group-hover:text-[#ff6b4a] transition-colors leading-tight">
                                                            {client.name}
                                                        </h3>
                                                        {client.code && (
                                                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                                                                {client.code}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleOpenModal(client); }}
                                                        className="p-2 rounded-full bg-slate-100 hover:bg-white text-slate-400 hover:text-[#ff6b4a] transition-all shadow-sm hover:shadow-md"
                                                    >
                                                        <FiEdit2 size={14} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Details */}
                                            <div className="space-y-3 relative z-10 mb-6">
                                                <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50/50 border border-slate-100">
                                                    <FiMapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                                                    <p className="text-sm text-slate-600 font-medium line-clamp-2">
                                                        {client.address || "No address provided"}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Card Footer */}
                                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between relative z-10">
                                            <span className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${client.is_active
                                                ? "bg-emerald-100/50 text-emerald-600 border border-emerald-200/50"
                                                : "bg-slate-100 text-slate-500 border border-slate-200"
                                                }`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${client.is_active ? "bg-emerald-500" : "bg-slate-400"}`}></span>
                                                {client.is_active ? "Active" : "Inactive"}
                                            </span>

                                            <button
                                                onClick={() => handleDelete(client.id)}
                                                className="text-xs font-bold text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1 group/del"
                                            >
                                                <FiTrash2 className="group-hover/del:scale-110 transition-transform" />
                                                DELETE
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}

                {/* Modal (Light Theme) */}
                <AnimatePresence>
                    {showModal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                            <motion.div
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
                                onClick={handleCloseModal}
                            />
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                                animate={{ scale: 1, opacity: 1, y: 0 }}
                                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                                className="relative bg-white border border-white/40 w-full max-w-md p-8 shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-[32px] overflow-hidden"
                            >
                                {/* Modal Header */}
                                <div className="flex justify-between items-center mb-8">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-800">
                                            {editingClient ? "Edit Client" : "New Client"}
                                        </h2>
                                        <p className="text-slate-500 text-sm">Enter client details below</p>
                                    </div>
                                    <button
                                        onClick={handleCloseModal}
                                        className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
                                    >
                                        <FiXCircle className="w-6 h-6" />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Client Name</label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]/20 focus:border-[#ff6b4a] transition-all font-semibold"
                                            placeholder="e.g. Hyundai"
                                            autoFocus
                                        />
                                        {errors.name && <p className="text-red-500 text-xs mt-1 font-bold">{errors.name}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Client Code</label>
                                        <input
                                            type="text"
                                            name="code"
                                            value={formData.code}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]/20 focus:border-[#ff6b4a] transition-all font-mono uppercase"
                                            placeholder="e.g. HYU-001"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Address</label>
                                        <textarea
                                            name="address"
                                            value={formData.address}
                                            onChange={handleChange}
                                            rows="3"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]/20 focus:border-[#ff6b4a] transition-all font-medium resize-none"
                                            placeholder="Work site / branch address"
                                        />
                                    </div>

                                    <div className="flex items-center space-x-3 pt-2 p-4 rounded-xl bg-slate-50 border border-slate-100">
                                        <input
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleChange}
                                            id="is_active"
                                            className="w-5 h-5 text-[#ff6b4a] rounded focus:ring-[#ff6b4a] border-slate-300"
                                        />
                                        <label htmlFor="is_active" className="text-sm font-bold text-slate-700 cursor-pointer select-none">
                                            Active Status
                                        </label>
                                    </div>

                                    <div className="flex space-x-4 pt-4">
                                        <button
                                            type="button"
                                            onClick={handleCloseModal}
                                            className="flex-1 px-4 py-3.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all font-bold border border-slate-200"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="flex-1 px-4 py-3.5 bg-[#ff6b4a] hover:shadow-lg hover:shadow-orange-500/30 text-white rounded-xl transition-all font-bold tracking-wide"
                                        >
                                            Save Client
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>

            </div>
        </div>
    );
};

export default ClientList;
