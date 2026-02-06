import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Api from "../../Api";
import { motion } from "framer-motion";
import { FiBriefcase, FiMapPin, FiPlus, FiArrowLeft, FiUsers, FiSearch } from "react-icons/fi";

const CompanyClients = () => {
    const { companyId } = useParams();
    const navigate = useNavigate();
    const [clients, setClients] = useState([]);
    const [company, setCompany] = useState(null);
    const [loading, setLoading] = useState(true);

    // Filter/Search (basic)
    const [search, setSearch] = useState("");

    useEffect(() => {
        fetchData();
    }, [companyId]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const clientsRes = await Api.get(`/api/v1/clients?companyId=${companyId}&limit=100`);
            setClients(clientsRes.data.data || []);

            const compRes = await Api.get(`/api/v1/master/companies?page=1&limit=100`);
            const found = compRes.data.data.find(c => c.id == companyId);
            setCompany(found);

        } catch (error) {
            console.error("Error loading clients", error);
        } finally {
            setLoading(false);
        }
    };

    const filtered = clients.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="p-8 max-w-7xl mx-auto min-h-screen">
            <button
                onClick={() => navigate("/client-management")}
                className="group flex items-center text-slate-500 hover:text-[#ff6b4a] mb-8 transition-colors"
            >
                <div className="p-2 rounded-full bg-white/50 group-hover:bg-[#ff6b4a]/10 mr-2 transition-all">
                    <FiArrowLeft className="w-5 h-5" />
                </div>
                <span className="font-medium">Back to Agencies</span>
            </button>

            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">
                        {company ? `${company.name}` : "Loading..."}
                        <span className="text-[#ff6b4a]">.Clients</span>
                    </h1>
                    <p className="text-slate-500 text-lg font-medium">Manage work sites and branch locations for this agency.</p>
                </div>

                <button
                    className="flex items-center px-6 py-3 bg-[#ff6b4a] hover:bg-[#e05e40] text-white rounded-2xl shadow-lg shadow-orange-200 transition-all transform hover:scale-105 font-bold"
                    onClick={() => alert("To implement: Add Client Modal with pre-filled companyId")}
                >
                    <FiPlus className="mr-2 w-5 h-5" /> Add New Client
                </button>
            </div>

            <div className="relative max-w-md w-full mb-10">
                <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                <input
                    type="text"
                    placeholder="Search clients / locations..."
                    className="w-full pl-12 pr-4 py-4 bg-white/70 backdrop-blur-xl border border-white/60 rounded-2xl shadow-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]/30 focus:border-[#ff6b4a]/50 transition-all"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#ff6b4a]"></div>
                </div>
            ) : filtered.length === 0 ? (
                <div className="bg-white/40 backdrop-blur-md rounded-3xl p-12 text-center border border-white/50 shadow-sm">
                    <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                        <FiBriefcase className="w-10 h-10" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-700 mb-2">No Clients Found</h3>
                    <p className="text-slate-500">There are no client sites connected to this agency yet.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filtered.map(client => (
                        <motion.div
                            key={client.id}
                            whileHover={{ y: -5 }}
                            className="group bg-white/70 backdrop-blur-xl rounded-3xl p-6 shadow-lg shadow-slate-200/50 border border-white/60 cursor-pointer hover:shadow-xl hover:shadow-[#ff6b4a]/10 hover:border-[#ff6b4a]/30 transition-all"
                            onClick={() => navigate(`/client-management/${companyId}/${client.id}`)}
                        >
                            <div className="flex justify-between items-start mb-6">
                                <div className="p-3.5 bg-gradient-to-br from-indigo-50 to-blue-50 text-[#1D90D9] rounded-2xl shadow-inner group-hover:scale-110 transition-transform">
                                    <FiMapPin className="w-6 h-6" />
                                </div>
                                <div className="bg-slate-100 text-slate-500 text-xs px-3 py-1.5 rounded-full flex items-center font-bold border border-slate-200">
                                    <FiUsers className="mr-1.5" /> View Team
                                </div>
                            </div>

                            <h3 className="text-xl font-bold text-slate-800 mb-1 group-hover:text-[#1D90D9] transition-colors">
                                {client.name}
                            </h3>
                            <p className="text-xs font-mono text-slate-400 bg-slate-50 inline-block px-2 py-1 rounded-md mb-3 border border-slate-100">
                                {client.code}
                            </p>

                            <p className="text-sm text-slate-500 line-clamp-2 h-10 leading-relaxed">
                                {client.address || "No address provided"}
                            </p>

                            <div className="mt-6 pt-4 border-t border-slate-100/50 flex justify-end">
                                <span className="text-xs font-bold text-[#ff6b4a] opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
                                    Manage Site <FiArrowLeft className="ml-1 rotate-180" />
                                </span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CompanyClients;
