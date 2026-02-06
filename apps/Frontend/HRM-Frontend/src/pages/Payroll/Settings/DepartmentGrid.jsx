import React, { useState, useEffect } from "react";
import Api from "../../../Api";
import { FiLayers, FiArrowRight } from "react-icons/fi";

const DepartmentGrid = ({ companyId, clientId, onSelect }) => {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDepartments();
    }, [companyId, clientId]);

    const fetchDepartments = async () => {
        try {
            const response = await Api.get("/api/v1/master/departments", {
                params: {
                    company_id: companyId,
                    client_id: clientId,
                    is_active: true
                }
            });
            if (response.data.success) {
                setDepartments(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching departments:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <div className="w-12 h-12 border-4 border-fuchsia-200 border-t-fuchsia-600 rounded-full animate-spin"></div>
                <p className="mt-4 text-slate-400 font-bold">Loading departments...</p>
            </div>
        );
    }

    return (
        <div>
            <h2 className="text-2xl font-black text-slate-800 mb-8 flex items-center">
                <span className="w-10 h-10 rounded-2xl bg-fuchsia-600 text-white flex items-center justify-center mr-4 text-lg font-bold shadow-lg shadow-fuchsia-200">3</span>
                Select Department
            </h2>

            {departments.length === 0 ? (
                <div className="text-center py-16 bg-white/40 rounded-[32px] border-2 border-dashed border-slate-200 backdrop-blur-md">
                    <p className="text-slate-500 text-lg font-medium">No departments found.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {departments.map((dept) => (
                        <div
                            key={dept.id}
                            onClick={() => onSelect(dept)}
                            className="group bg-white/70 backdrop-blur-xl p-6 rounded-[24px] border border-white/60 shadow-lg shadow-slate-100/50 cursor-pointer hover:shadow-2xl hover:shadow-fuchsia-100/40 hover:-translate-y-1 hover:bg-white/90 transition-all duration-300 relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-24 h-24 bg-fuchsia-500/5 rounded-full blur-2xl -mr-12 -mt-12 transition-all group-hover:bg-fuchsia-500/10"></div>

                            <div className="flex justify-between items-start mb-6 relative z-10">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-fuchsia-200">
                                    <FiLayers className="w-6 h-6" />
                                </div>
                                <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300 border border-slate-100 text-fuchsia-600">
                                    <FiArrowRight size={16} />
                                </div>
                            </div>

                            <h3 className="text-lg font-black text-slate-800 tracking-tight group-hover:text-fuchsia-600 transition-colors relative z-10 leading-tight">
                                {dept.name}
                            </h3>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default DepartmentGrid;
