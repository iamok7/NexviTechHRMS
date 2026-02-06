// src/Components/profile/ProfileTabs.jsx
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiGrid, FiUser, FiBriefcase, FiFileText, FiUsers } from "react-icons/fi";

const tabs = [
    { id: "overview", label: "Overview", icon: FiGrid },
    { id: "personal", label: "Personal", icon: FiUser },
    { id: "work", label: "Work", icon: FiBriefcase },
    { id: "documents", label: "Documents", icon: FiFileText },
];

const ProfileTabs = ({ activeTab, onChange, showTeamTab }) => {
    const visibleTabs = showTeamTab
        ? [...tabs, { id: "team", label: "Team", icon: FiUsers }]
        : tabs;

    return (
        <div className="flex items-center gap-1.5 p-1.5 bg-white/40 backdrop-blur-xl rounded-2xl border border-white/40 shadow-sm w-fit">
            {visibleTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.icon;

                return (
                    <button
                        key={tab.id}
                        onClick={() => onChange(tab.id)}
                        className={`relative px-4 py-2 rounded-xl text-sm font-bold transition-all duration-300 flex items-center gap-2 z-10 ${isActive ? "text-white" : "text-slate-500 hover:text-indigo-600 hover:bg-white/40"
                            }`}
                    >
                        {isActive && (
                            <motion.div
                                layoutId="activeTab"
                                className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-violet-600 rounded-xl shadow-lg shadow-indigo-500/30"
                                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-2">
                            <Icon className={isActive ? "text-indigo-100" : ""} size={16} />
                            {tab.label}
                        </span>
                    </button>
                );
            })}
        </div>
    );
};

export default ProfileTabs;
