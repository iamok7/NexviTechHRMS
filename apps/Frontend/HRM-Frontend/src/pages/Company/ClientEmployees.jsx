import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Api from "../../Api";
import { FiArrowLeft, FiUser, FiPhone, FiMail } from "react-icons/fi";
import { motion } from "framer-motion";

const ClientEmployees = () => {
    const { companyId, clientId } = useParams();
    const navigate = useNavigate();
    const [employees, setEmployees] = useState([]);
    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [clientId]);

    const fetchData = async () => {
        try {
            setLoading(true);
            // 1. Get Client Details
            const clientRes = await Api.get(`/api/v1/clients/${clientId}`);
            if (clientRes.data.success) {
                setClient(clientRes.data.data);
            }

            // 2. Get Employees for this Client
            // Ensure endpoint filters by client_id AND company_id for safety
            const empRes = await Api.get(`/api/v1/employees?clientId=${clientId}&companyId=${companyId}&limit=100`);
            if (empRes.data.success) {
                setEmployees(empRes.data.data || []);
            }
        } catch (error) {
            console.error("Error fetching data", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto min-h-screen">
            <button
                onClick={() => navigate(`/client-management/${companyId}`)}
                className="group flex items-center text-slate-500 hover:text-[#ff6b4a] mb-8 transition-colors"
            >
                <div className="p-2 rounded-full bg-white/50 group-hover:bg-[#ff6b4a]/10 mr-2 transition-all">
                    <FiArrowLeft className="w-5 h-5" />
                </div>
                <span className="font-medium">Back to Clients</span>
            </button>

            <div className="mb-10">
                <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">
                    {client ? `${client.name}` : "Loading..."}
                    <span className="text-[#ff6b4a]">.Employees</span>
                </h1>
                <p className="text-slate-500 text-lg font-medium">
                    Manage the workforce assigned to this site.
                </p>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#ff6b4a]"></div>
                </div>
            ) : employees.length === 0 ? (
                <div className="bg-white/40 backdrop-blur-md rounded-3xl p-12 text-center border border-white/50 shadow-sm">
                    <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                        <FiUser className="w-10 h-10" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-700 mb-2">No Employees Found</h3>
                    <p className="text-slate-500">There are no employees currently assigned to this client site.</p>
                </div>
            ) : (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/40 border border-white/60 overflow-hidden"
                >
                    <table className="w-full text-left">
                        <thead className="bg-slate-50/50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                            <tr>
                                <th className="px-8 py-5">Name & Code</th>
                                <th className="px-8 py-5">Designation</th>
                                <th className="px-8 py-5">Contact Info</th>
                                <th className="px-8 py-5">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100/80">
                            {employees.map(emp => (
                                <tr key={emp.id} className="hover:bg-white/60 transition-colors">
                                    <td className="px-8 py-5">
                                        <div className="flex items-center">
                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1D90D9] to-blue-600 text-white flex items-center justify-center mr-4 shadow-lg shadow-blue-200 font-bold text-sm">
                                                {emp.first_name[0]}
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-800 text-base">{emp.first_name} {emp.last_name}</div>
                                                <div className="text-xs text-slate-400 font-mono mt-0.5">{emp.code}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <div className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold border border-indigo-100">
                                            {emp.designation_name || "N/A"}
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <div className="flex flex-col space-y-1.5">
                                            {emp.phone && (
                                                <span className="flex items-center text-sm text-slate-600 font-medium">
                                                    <FiPhone className="w-3.5 h-3.5 mr-2 text-[#ff6b4a]" />
                                                    {emp.phone}
                                                </span>
                                            )}
                                            {emp.email && (
                                                <span className="flex items-center text-sm text-slate-500">
                                                    <FiMail className="w-3.5 h-3.5 mr-2 text-slate-400" />
                                                    {emp.email}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${emp.status === 'active'
                                                ? 'bg-emerald-100/80 text-emerald-700 border border-emerald-200/50'
                                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                                            }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full mr-2 ${emp.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'
                                                }`}></span>
                                            {emp.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </motion.div>
            )}
        </div>
    );
};

export default ClientEmployees;
