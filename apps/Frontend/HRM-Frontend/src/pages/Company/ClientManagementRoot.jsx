import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Api from "../../Api";
import { motion } from "framer-motion";
import { FiBriefcase, FiArrowRight, FiSearch } from "react-icons/fi";

const ClientManagementRoot = () => {
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        try {
            setLoading(true);
            const response = await Api.get("/api/v1/master/companies?page=1&limit=100");
            if (response.data.success) {
                setCompanies(response.data.data || []);
            }
        } catch (error) {
            console.error("Error fetching companies:", error);
        } finally {
            setLoading(false);
        }
    };

    const filtered = companies.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.code.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="p-8 max-w-7xl mx-auto min-h-screen">
            <div className="mb-10">
                <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">
                    Agency <span className="text-[#ff6b4a]">Management</span>
                </h1>
                <p className="text-slate-500 text-lg font-medium">Select an Agency (Company) to view its Clients and Sites.</p>
            </div>

            <div className="relative max-w-md w-full mb-10">
                <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                <input
                    type="text"
                    placeholder="Search agencies..."
                    className="w-full pl-12 pr-4 py-4 bg-white/70 backdrop-blur-xl border border-white/60 rounded-2xl shadow-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]/30 focus:border-[#ff6b4a]/50 transition-all shadow-slate-200"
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
                    <h3 className="text-xl font-bold text-slate-700 mb-2">No Agencies Found</h3>
                    <p className="text-slate-500">Try adjusting your search criteria.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filtered.map(company => (
                        <motion.div
                            key={company.id}
                            whileHover={{ y: -5 }}
                            whileTap={{ scale: 0.98 }}
                            className="group bg-white/70 backdrop-blur-xl rounded-3xl p-6 shadow-lg shadow-slate-200/50 border border-white/60 cursor-pointer hover:shadow-xl hover:shadow-[#ff6b4a]/10 hover:border-[#ff6b4a]/30 transition-all"
                            onClick={() => navigate(`/client-management/${company.id}`)}
                        >
                            <div className="flex items-center justify-between mb-6">
                                <div className="p-3.5 bg-gradient-to-br from-indigo-50 to-blue-50 text-[#1D90D9] rounded-2xl shadow-inner group-hover:scale-110 transition-transform">
                                    <FiBriefcase className="w-6 h-6" />
                                </div>
                                <div className="bg-white rounded-full p-2 text-slate-300 group-hover:text-[#ff6b4a] transition-colors border border-slate-100 group-hover:border-[#ff6b4a]/20">
                                    <FiArrowRight className="w-5 h-5" />
                                </div>
                            </div>

                            <h3 className="text-xl font-bold text-slate-800 mb-1 group-hover:text-[#1D90D9] transition-colors">
                                {company.name}
                            </h3>
                            <p className="text-xs font-mono text-slate-400 bg-slate-50 inline-block px-2 py-1 rounded-md border border-slate-100">
                                {company.code}
                            </p>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ClientManagementRoot;
