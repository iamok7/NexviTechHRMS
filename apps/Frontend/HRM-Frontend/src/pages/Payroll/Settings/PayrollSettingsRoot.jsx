import React, { useState, useEffect } from "react";
import { FiChevronRight, FiHome, FiBriefcase, FiUsers, FiLayers, FiSettings, FiStar } from "react-icons/fi";
import CompanyGrid from "./CompanyGrid";
import ClientGrid from "./ClientGrid";
import DepartmentGrid from "./DepartmentGrid";
import DesignationGrid from "./DesignationGrid";
import PolicyEditor from "./PolicyEditor";

const PayrollSettingsRoot = () => {
    // Navigation State
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [selectedClient, setSelectedClient] = useState(null);
    const [selectedDepartment, setSelectedDepartment] = useState(null);
    const [selectedDesignation, setSelectedDesignation] = useState(null);

    // Breadcrumb handler
    const resetToRoot = () => {
        setSelectedCompany(null);
        setSelectedClient(null);
        setSelectedDepartment(null);
        setSelectedDesignation(null);
    };

    const resetToCompany = () => {
        setSelectedClient(null);
        setSelectedDepartment(null);
        setSelectedDesignation(null);
    };

    const resetToClient = () => {
        setSelectedDepartment(null);
        setSelectedDesignation(null);
    };

    const resetToDepartment = () => {
        setSelectedDesignation(null);
    };

    return (
        <div className="min-h-screen font-sans text-slate-800 bg-slate-50 relative p-8">
            {/* Liquid Background */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-200/40 rounded-full blur-[100px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-purple-200/40 rounded-full blur-[100px]" />
            </div>

            <div className="max-w-[1600px] mx-auto space-y-8 relative z-10">
                {/* Header & Breadcrumbs */}
                <div className="space-y-6">
                    <div>
                        <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">
                            Payroll Settings
                        </h1>
                        <p className="text-slate-500 text-lg font-medium flex items-center gap-2">
                            <FiSettings className="text-indigo-500" />
                            Configure policies and rules for your organization
                        </p>
                    </div>

                    {/* Modern Glass Breadcrumbs */}
                    <div className="bg-white/70 backdrop-blur-xl border border-white/60 p-2 pr-6 rounded-[24px] inline-flex items-center flex-wrap gap-2 shadow-xl shadow-indigo-100/20">
                        <button
                            onClick={resetToRoot}
                            className={`flex items-center px-5 py-3 rounded-2xl transition-all duration-300 font-bold ${!selectedCompany
                                ? "bg-slate-900 text-white shadow-lg shadow-slate-900/30 scale-105"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-700 hover:shadow-sm"
                                }`}
                        >
                            <FiHome className="mr-2" />
                            Companies
                        </button>

                        {selectedCompany && (
                            <>
                                <FiChevronRight className="text-slate-300" />
                                <button
                                    onClick={resetToCompany}
                                    className={`flex items-center px-5 py-3 rounded-2xl transition-all duration-300 font-bold ${selectedCompany && !selectedClient
                                        ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-500/30 scale-105"
                                        : "text-slate-500 hover:bg-slate-100 hover:text-indigo-600 hover:shadow-sm"
                                        }`}
                                >
                                    <FiBriefcase className="mr-2" />
                                    {selectedCompany.name}
                                </button>
                            </>
                        )}

                        {selectedClient && (
                            <>
                                <FiChevronRight className="text-slate-300" />
                                <button
                                    onClick={resetToClient}
                                    className={`flex items-center px-5 py-3 rounded-2xl transition-all duration-300 font-bold ${selectedClient && !selectedDepartment
                                        ? "bg-gradient-to-r from-violet-600 to-violet-500 text-white shadow-lg shadow-violet-500/30 scale-105"
                                        : "text-slate-500 hover:bg-slate-100 hover:text-violet-600 hover:shadow-sm"
                                        }`}
                                >
                                    <FiUsers className="mr-2" />
                                    {selectedClient.name}
                                </button>
                            </>
                        )}

                        {selectedDepartment && (
                            <>
                                <FiChevronRight className="text-slate-300" />
                                <button
                                    onClick={resetToDepartment}
                                    className={`flex items-center px-5 py-3 rounded-2xl transition-all duration-300 font-bold ${selectedDepartment && !selectedDesignation
                                        ? "bg-gradient-to-r from-fuchsia-600 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/30 scale-105"
                                        : "text-slate-500 hover:bg-slate-100 hover:text-fuchsia-600 hover:shadow-sm"
                                        }`}
                                >
                                    <FiLayers className="mr-2" />
                                    {selectedDepartment.name}
                                </button>
                            </>
                        )}

                        {selectedDesignation && (
                            <>
                                <FiChevronRight className="text-slate-300" />
                                <div className="flex items-center px-5 py-3 rounded-2xl bg-gradient-to-r from-pink-600 to-pink-500 text-white shadow-lg shadow-pink-500/30 scale-105 font-bold animate-in fade-in zoom-in duration-300">
                                    <FiStar className="mr-2" />
                                    {selectedDesignation.name}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Content Area - Conditional Rendering with Animation */}
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {!selectedCompany && (
                        <CompanyGrid onSelect={setSelectedCompany} />
                    )}

                    {selectedCompany && !selectedClient && (
                        <ClientGrid
                            companyId={selectedCompany.id}
                            onSelect={setSelectedClient}
                        />
                    )}

                    {selectedCompany && selectedClient && !selectedDepartment && (
                        <DepartmentGrid
                            companyId={selectedCompany.id}
                            clientId={selectedClient.id}
                            onSelect={setSelectedDepartment}
                        />
                    )}

                    {selectedCompany && selectedClient && selectedDepartment && !selectedDesignation && (
                        <DesignationGrid
                            departmentId={selectedDepartment.id}
                            onSelect={setSelectedDesignation}
                        />
                    )}

                    {selectedCompany && selectedClient && selectedDepartment && selectedDesignation && (
                        <PolicyEditor
                            company={selectedCompany}
                            client={selectedClient}
                            department={selectedDepartment}
                            designation={selectedDesignation}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default PayrollSettingsRoot;
