import React, { useState, useEffect } from "react";
import Api from "../../../Api";
import { FiUsers, FiArrowRight } from "react-icons/fi";

const ClientGrid = ({ companyId, onSelect }) => {
    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (companyId) {
            fetchClients();
        }
    }, [companyId]);

    const fetchClients = async () => {
        try {
            // Assuming endpoint supports filtering by company
            const response = await Api.get(`/api/v1/clients?companyId=${companyId}`);
            if (response.data.success) {
                setClients(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching clients:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="mt-4 text-slate-400 font-bold">Loading clients...</p>
            </div>
        );
    }

    return (
        <div>
            <h2 className="text-2xl font-black text-slate-800 mb-8 flex items-center">
                <span className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mr-4 text-lg font-bold shadow-lg shadow-indigo-200">2</span>
                Select Client
            </h2>

            {clients.length === 0 ? (
                <div className="text-center py-16 bg-white/40 rounded-[32px] border-2 border-dashed border-slate-200 backdrop-blur-md">
                    <p className="text-slate-500 text-lg font-medium">No clients found for this company.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {clients.map((client) => (
                        <div
                            key={client.id}
                            onClick={() => onSelect(client)}
                            className="group bg-white/70 backdrop-blur-xl p-8 rounded-[32px] border border-white/60 shadow-xl shadow-slate-100/50 cursor-pointer hover:shadow-2xl hover:shadow-violet-100/40 hover:-translate-y-1 hover:bg-white/90 transition-all duration-300 relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/5 rounded-full blur-3xl -mr-16 -mt-16 transition-all group-hover:bg-violet-500/10"></div>

                            <div className="flex justify-between items-start mb-8 relative z-10">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-violet-200">
                                    {(client.name || "?").charAt(0)}
                                </div>
                                <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300 border border-slate-100 text-violet-600">
                                    <FiArrowRight size={20} />
                                </div>
                            </div>

                            <h3 className="text-2xl font-black text-slate-800 mb-2 tracking-tight leading-tight group-hover:text-violet-600 transition-colors relative z-10">
                                {client.name}
                            </h3>
                            <div className="flex items-center space-x-2 text-sm text-slate-500 font-bold bg-white/50 p-2 rounded-xl w-fit border border-slate-100 relative z-10 group-hover:border-violet-100 transition-colors">
                                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                                <span>{client.location || "Main Branch"}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ClientGrid;
