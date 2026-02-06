// src/pages/Tasks/TaskCard.jsx
import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { FiClock, FiMoreHorizontal, FiUser, FiCalendar, FiAlertCircle } from 'react-icons/fi';

export default function TaskCard({ task, index, onClick }) {
    // --- Safety Guard ---
    if (!task || !task.id) return null;

    const isOverdue = task.due_date && new Date(task.due_date) < new Date();

    // Modern "Soft UI" Color Palette for Tags
    const getPriorityStyle = (p) => {
        switch (p) {
            case 'High':
                return "bg-rose-50 text-rose-600 border border-rose-100 ring-1 ring-rose-50";
            case 'Medium':
                return "bg-amber-50 text-amber-600 border border-amber-100 ring-1 ring-amber-50";
            case 'Low':
                return "bg-emerald-50 text-emerald-600 border border-emerald-100 ring-1 ring-emerald-50";
            default:
                return "bg-slate-50 text-slate-500 border border-slate-100";
        }
    };

    // Helper to format date cleanly (e.g., "Oct 24")
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    return (
        <Draggable draggableId={String(task.id)} index={index}>
            {(provided, snapshot) => (
                <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    onClick={onClick}
                    style={provided.draggableProps.style}
                    className={`
                        group relative w-full bg-white p-5 rounded-[20px]
                        transition-all duration-300 ease-[cubic-bezier(0.25,0.8,0.25,1)]
                        cursor-pointer border border-slate-100/80
                        ${snapshot.isDragging
                            ? "shadow-[0_20px_50px_-12px_rgba(99,102,241,0.25)] ring-2 ring-indigo-500/20 rotate-2 scale-[1.02] z-50"
                            : "shadow-[0_2px_8px_-2px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_30px_-8px_rgba(99,102,241,0.15)] hover:-translate-y-1 hover:border-indigo-100"
                        }
                    `}
                >
                    {/* --- Card Header: Priority & Actions --- */}
                    <div className="flex justify-between items-center mb-3">
                        <span className={`
                            text-[10px] font-extrabold px-2.5 py-1 rounded-lg uppercase tracking-wider 
                            flex items-center gap-1.5 transition-colors ${getPriorityStyle(task.priority)}
                        `}>
                            <span className={`w-1.5 h-1.5 rounded-full ${task.priority === 'High' ? 'bg-rose-500' :
                                    task.priority === 'Medium' ? 'bg-amber-500' :
                                        task.priority === 'Low' ? 'bg-emerald-500' : 'bg-slate-400'
                                }`} />
                            {task.priority || "Normal"}
                        </span>

                        <button className="text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 p-1.5 rounded-lg transition-all opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0">
                            <FiMoreHorizontal size={18} />
                        </button>
                    </div>

                    {/* --- Card Content --- */}
                    <div className="mb-4">
                        <h4 className="text-slate-800 font-bold text-[15px] leading-snug mb-1.5 tracking-tight group-hover:text-indigo-600 transition-colors">
                            {task.title}
                        </h4>
                        {task.description && (
                            <p className="text-slate-400 text-xs font-medium line-clamp-2 leading-relaxed">
                                {task.description}
                            </p>
                        )}
                    </div>

                    {/* --- Card Footer: Meta Info --- */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-50/80 mt-2">
                        {/* Due Date Pill */}
                        {task.due_date ? (
                            <div className={`
                                flex items-center gap-1.5 text-[11px] font-bold px-2 py-1 rounded-md transition-colors
                                ${isOverdue
                                    ? "bg-rose-50 text-rose-500 border border-rose-100"
                                    : "bg-slate-50 text-slate-500 border border-slate-100 group-hover:bg-indigo-50 group-hover:text-indigo-500 group-hover:border-indigo-100"
                                }
                            `}>
                                {isOverdue ? <FiAlertCircle size={12} /> : <FiCalendar size={12} />}
                                <span>{formatDate(task.due_date)}</span>
                            </div>
                        ) : (
                            <div className="text-[11px] font-medium text-slate-300 italic">No Due Date</div>
                        )}

                        {/* Assignee Avatar with Gradient */}
                        <div className="flex -space-x-2">
                            {task.assignee_name ? (
                                <div
                                    className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center text-[10px] font-bold ring-2 ring-white shadow-sm"
                                    title={task.assignee_name}
                                >
                                    {task.assignee_name.charAt(0)}
                                </div>
                            ) : (
                                <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center ring-2 ring-white border border-slate-200 border-dashed">
                                    <FiUser size={12} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </Draggable>
    );
}