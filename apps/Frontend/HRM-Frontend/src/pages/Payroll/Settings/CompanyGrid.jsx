import React, { useState, useEffect } from "react";
import Api from "../../../Api";
import { FiBriefcase, FiArrowRight } from "react-icons/fi";

const CompanyGrid = ({ onSelect }) => {
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        try {
            const response = await Api.get("/api/v1/master/companies");
            console.log("Companies Response:", response.data);
            if (response.data.success) {
                const data = response.data.data;
                // Robust extraction like in CompanyList.jsx
                const list = Array.isArray(data) ? data : (data?.data || []);
                setCompanies(list);
            }
        } catch (error) {
            console.error("Error fetching companies:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="mt-4 text-slate-400 font-bold">Loading companies...</p>
            </div>
        );
    }

    return (
        <div>
            <h2 className="text-2xl font-black text-slate-800 mb-8 flex items-center">
                <span className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center mr-4 text-lg font-bold shadow-lg shadow-slate-300">1</span>
                Select Company
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {companies.length === 0 ? (
                    <div className="col-span-full text-center py-16 bg-white/40 rounded-[32px] border-2 border-dashed border-slate-200 backdrop-blur-md">
                        <p className="text-slate-500 text-lg font-medium">No companies found in the system.</p>
                    </div>
                ) : (
                    companies.map((company) => (
                        <div
                            key={company.id}
                            onClick={() => onSelect(company)}
                            className="group bg-white/70 backdrop-blur-xl p-8 rounded-[32px] border border-white/60 shadow-xl shadow-slate-100/50 cursor-pointer hover:shadow-2xl hover:shadow-indigo-100/40 hover:-translate-y-1 hover:bg-white/90 transition-all duration-300 relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-16 -mt-16 transition-all group-hover:bg-indigo-500/10"></div>

                            <div className="flex justify-between items-start mb-8 relative z-10">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-indigo-200">
                                    {(company.name || "?").charAt(0)}
                                </div>
                                <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300 border border-slate-100 text-indigo-600">
                                    <FiArrowRight size={20} />
                                </div>
                            </div>

                            <h3 className="text-2xl font-black text-slate-800 mb-2 tracking-tight leading-tight group-hover:text-indigo-600 transition-colors relative z-10">
                                {company.name}
                            </h3>
                            <p className="text-sm font-bold text-slate-400 font-mono tracking-wide relative z-10 mb-6 group-hover:text-slate-500 transition-colors">{company.code}</p>

                            <div className="pt-6 border-t border-slate-100 flex justify-between items-center text-sm relative z-10">
                                <span className="text-slate-500 font-bold group-hover:text-slate-800 transition-colors">Configure Policies</span>
                                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 font-bold text-xs tracking-wide uppercase">Active</span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default CompanyGrid;
