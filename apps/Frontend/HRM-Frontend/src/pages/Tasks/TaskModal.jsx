// src/pages/Tasks/TaskModal.jsx
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiX, FiTrash2, FiUser, FiFlag, FiMessageSquare,
    FiSend, FiImage, FiPaperclip, FiCheckCircle, FiMoreHorizontal,
    FiCalendar, FiClock
} from 'react-icons/fi';
import api from '../../Api';

export default function TaskModal({ isOpen, onClose, onSubmit, task, employees, onDelete, currentUser }) {
    // --- Form State ---
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        priority: "Medium",
        assignee_id: "",
        due_date: "",
        status: "To Do"
    });

    // --- Chat State ---
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [loadingComments, setLoadingComments] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [isInputFocused, setIsInputFocused] = useState(false);

    // --- Refs ---
    const fileInputRef = useRef(null);
    const commentEndRef = useRef(null);

    // --- Permissions ---
    const roles = currentUser?.roles || [];
    const isHighAuthority = roles.some(r => ['admin', 'manager', 'hr'].includes(r));
    const isCreator = task && currentUser && task.created_by_id === currentUser.id;
    const isReadOnly = task && !isHighAuthority && !isCreator;

    // --- Effects ---
    useEffect(() => {
        if (task) {
            setFormData({
                title: task.title || "",
                description: task.description || "",
                priority: task.priority || "Medium",
                assignee_id: task.assignee_id || "",
                due_date: task.due_date ? task.due_date.split('T')[0] : "",
                status: task.status || "To Do"
            });
            fetchComments();
        } else {
            setFormData({ title: "", description: "", priority: "Medium", assignee_id: "", due_date: "", status: "To Do" });
            setComments([]);
        }
    }, [task]);

    useEffect(() => {
        commentEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [comments]);

    // --- API Calls ---
    const fetchComments = async () => {
        if (!task?.id) return;
        setLoadingComments(true);
        try {
            const res = await api.get(`/api/v1/tasks/${task.id}/comments`);
            if (res.data.success) setComments(res.data.data);
        } catch (err) { console.error("Comment fetch error", err); }
        finally { setLoadingComments(false); }
    };

    const handleAddComment = async () => {
        if (!newComment.trim() && !selectedFile) return;

        const payload = new FormData();
        payload.append("content", newComment);
        if (selectedFile) payload.append("image", selectedFile);

        try {
            const res = await api.post(`/api/v1/tasks/${task.id}/comments`, payload, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            if (res.data.success) {
                setComments([...comments, res.data.data]);
                setNewComment("");
                setSelectedFile(null);
            }
        } catch (err) { console.error("Comment post error", err); }
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        if (!isReadOnly) onSubmit(formData);
    };

    if (!isOpen) return null;

    return createPortal(
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 font-sans">
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-all"
                />

                {/* Modal Container */}
                <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 20 }}
                    className="bg-white/95 w-full max-w-6xl h-[85vh] rounded-[40px] shadow-2xl flex overflow-hidden relative z-[101] border border-white/60 backdrop-blur-2xl"
                >

                    {/* --- LEFT PANEL: Task Details (60%) --- */}
                    <div className="flex-1 flex flex-col bg-white/50 backdrop-blur-xl relative">
                        {/* Header */}
                        <div className="px-8 py-6 border-b border-white/60 flex justify-between items-center sticky top-0 bg-white/80 backdrop-blur-md z-20">
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full shadow-sm ring-2 ring-white/50 ${task?.status === 'Done' ? 'bg-emerald-500' : 'bg-indigo-500'}`} />
                                <h2 className="text-xl font-black text-slate-800 tracking-tight">
                                    {task ? (isReadOnly ? "Task Overview" : "Edit Task") : "Create New Task"}
                                </h2>
                            </div>
                            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
                                <FiX size={20} />
                            </button>
                        </div>

                        {/* Form Content */}
                        <form id="taskForm" onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                            <div className="max-w-3xl space-y-8">
                                {/* Title */}
                                <div className="group">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block group-focus-within:text-indigo-500 transition-colors">Task Title</label>
                                    <input
                                        type="text"
                                        required
                                        disabled={isReadOnly}
                                        value={formData.title}
                                        onChange={e => setFormData({ ...formData, title: e.target.value })}
                                        className={`w-full text-3xl font-black text-slate-800 border-none p-0 focus:ring-0 placeholder:text-slate-300 bg-transparent ${isReadOnly ? 'cursor-not-allowed' : ''}`}
                                        placeholder="What needs to be done?"
                                    />
                                </div>

                                {/* Meta Data Grid */}
                                <div className="grid grid-cols-2 gap-6 p-6 bg-slate-50/50 rounded-[32px] border border-white/60 shadow-sm">
                                    <div className="space-y-6">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block flex items-center gap-1.5"><FiFlag /> Priority</label>
                                            <div className="relative">
                                                <select
                                                    value={formData.priority}
                                                    disabled={isReadOnly}
                                                    onChange={e => setFormData({ ...formData, priority: e.target.value })}
                                                    className="w-full pl-4 pr-10 py-3 bg-white border-none shadow-sm rounded-2xl text-sm font-bold text-slate-700 appearance-none focus:ring-4 focus:ring-indigo-100 cursor-pointer"
                                                >
                                                    <option value="Low">Low Priority</option>
                                                    <option value="Medium">Medium Priority</option>
                                                    <option value="High">High Priority</option>
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block flex items-center gap-1.5"><FiCalendar /> Due Date</label>
                                            <input
                                                type="date"
                                                value={formData.due_date}
                                                disabled={isReadOnly}
                                                onChange={e => setFormData({ ...formData, due_date: e.target.value })}
                                                className="w-full px-4 py-3 bg-white border-none shadow-sm rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-indigo-100 outline-none"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block flex items-center gap-1.5"><FiUser /> Assignee</label>
                                            <div className="relative">
                                                <select
                                                    value={formData.assignee_id}
                                                    disabled={isReadOnly}
                                                    onChange={e => setFormData({ ...formData, assignee_id: e.target.value })}
                                                    className="w-full pl-4 pr-10 py-3 bg-white border-none shadow-sm rounded-2xl text-sm font-bold text-slate-700 appearance-none focus:ring-4 focus:ring-indigo-100 cursor-pointer"
                                                >
                                                    <option value="">Unassigned</option>
                                                    {employees.map(emp => (
                                                        <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                                                    ))}
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block flex items-center gap-1.5"><FiClock /> Status</label>
                                            <div className="px-4 py-3 bg-white shadow-sm rounded-2xl text-sm font-bold text-slate-700 flex items-center justify-between border border-slate-100">
                                                {formData.status}
                                                <div className={`w-2.5 h-2.5 rounded-full ${formData.status === 'Done' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Description */}
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Description</label>
                                    <textarea
                                        value={formData.description}
                                        disabled={isReadOnly}
                                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                                        className="w-full p-0 bg-transparent border-none text-slate-600 text-base leading-relaxed focus:ring-0 resize-none min-h-[150px] placeholder:text-slate-300"
                                        placeholder="Add more details about this task..."
                                    />
                                </div>
                            </div>
                        </form>

                        {/* Footer */}
                        <div className="px-8 py-5 border-t border-slate-100 bg-white/80 backdrop-blur-xl flex justify-between items-center sticky bottom-0 z-20">
                            {task && !isReadOnly ? (
                                <button type="button" onClick={onDelete} className="text-slate-400 hover:text-rose-500 text-sm font-bold flex items-center gap-2 transition-colors px-4 py-2 hover:bg-rose-50 rounded-xl">
                                    <FiTrash2 /> Delete Task
                                </button>
                            ) : <span></span>}
                            <div className="flex gap-3">
                                <button type="button" onClick={onClose} className="px-6 py-3 rounded-2xl text-slate-500 font-bold hover:bg-slate-100 transition-colors">
                                    Cancel
                                </button>
                                {!isReadOnly && (
                                    <button
                                        onClick={() => document.getElementById('taskForm').requestSubmit()}
                                        className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg shadow-indigo-200 px-8 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all transform hover:scale-105 active:scale-95"
                                    >
                                        <FiCheckCircle /> Save Task
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* --- RIGHT PANEL: Discussion & Activity (40%) --- */}
                    {task && (
                        <div className="w-[420px] bg-slate-50/50 border-l border-white/60 flex flex-col backdrop-blur-md">
                            {/* Activity Header */}
                            <div className="px-6 py-6 border-b border-white/60 flex justify-between items-center bg-white/40 sticky top-0 z-10 backdrop-blur-md">
                                <h3 className="font-black text-slate-700 flex items-center gap-2 text-sm uppercase tracking-wider">
                                    <FiMessageSquare className="text-indigo-500" /> Discussion
                                    <span className="bg-indigo-100 text-indigo-600 text-[10px] px-2 py-0.5 rounded-full">{comments.length}</span>
                                </h3>
                                <button className="text-slate-400 hover:text-slate-600"><FiMoreHorizontal /></button>
                            </div>

                            {/* Comments List */}
                            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-6">
                                {loadingComments ? (
                                    <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-indigo-100 border-t-indigo-500 rounded-full animate-spin"></div></div>
                                ) : comments.length === 0 ? (
                                    <div className="text-center py-20 opacity-60">
                                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-sm border border-slate-100">
                                            <FiMessageSquare size={24} className="text-slate-300" />
                                        </div>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">No comments yet</p>
                                    </div>
                                ) : (
                                    <div className="space-y-6">
                                        {comments.map((c, i) => (
                                            <div key={c.id} className="flex gap-3 group animate-in fade-in slide-in-from-bottom-2 duration-300">
                                                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-100 to-white flex items-center justify-center text-xs font-black text-indigo-600 flex-shrink-0 shadow-sm border border-white">
                                                    {employees.find(e => e.user_id === c.user_id)?.first_name?.[0] || "U"}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1.5">
                                                        <span className="text-xs font-bold text-slate-700">
                                                            {employees.find(e => e.user_id === c.user_id)?.first_name || "User"}
                                                        </span>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                                                            {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                    <div className="bg-white p-4 rounded-2xl rounded-tl-none shadow-sm text-sm text-slate-600 leading-relaxed border border-white/60">
                                                        {c.content}
                                                        {c.image_url && (
                                                            <div className="mt-3">
                                                                <a href={`http://localhost:5000${c.image_url}`} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-slate-100 relative group/img">
                                                                    <img src={`http://localhost:5000${c.image_url}`} alt="Attachment" className="w-full h-32 object-cover transition-transform group-hover/img:scale-105" />
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                        <div ref={commentEndRef} />
                                    </div>
                                )}
                            </div>

                            {/* Input Area */}
                            <div className="p-6 bg-white/60 border-t border-white/60 z-20 backdrop-blur-xl">
                                {selectedFile && (
                                    <div className="mb-3 flex items-center gap-3 bg-indigo-50 border border-indigo-100 p-2 rounded-xl">
                                        <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-indigo-500 shadow-sm"><FiImage size={14} /></div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-bold text-indigo-700 truncate">{selectedFile.name}</p>
                                        </div>
                                        <button onClick={() => setSelectedFile(null)} className="p-1 hover:bg-indigo-100 rounded-full text-indigo-600 transition-colors"><FiX size={14} /></button>
                                    </div>
                                )}

                                <div className={`bg-white border rounded-[24px] transition-all duration-200 shadow-sm ${isInputFocused ? 'border-indigo-300 ring-4 ring-indigo-50' : 'border-slate-200'}`}>
                                    <div className="relative">
                                        <textarea
                                            value={newComment}
                                            onChange={e => setNewComment(e.target.value)}
                                            onFocus={() => setIsInputFocused(true)}
                                            onBlur={() => setIsInputFocused(false)}
                                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddComment(); } }}
                                            placeholder="Write a comment..."
                                            className="w-full bg-transparent border-none p-4 text-sm font-medium focus:ring-0 min-h-[50px] max-h-[120px] resize-none placeholder:text-slate-400"
                                            rows={1}
                                        />
                                        <div className="flex items-center justify-between px-3 pb-3">
                                            <div className="flex gap-1">
                                                <button onClick={() => fileInputRef.current?.click()} className={`p-2 rounded-xl transition-colors ${selectedFile ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-indigo-500 hover:bg-slate-50'}`}>
                                                    <FiPaperclip size={16} />
                                                </button>
                                                <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={e => e.target.files?.[0] && setSelectedFile(e.target.files[0])} />
                                            </div>
                                            <button
                                                onClick={handleAddComment}
                                                disabled={!newComment.trim() && !selectedFile}
                                                className="p-2.5 bg-slate-900 hover:bg-black text-white rounded-xl transition-all disabled:opacity-50 disabled:bg-slate-200 shadow-lg shadow-slate-200 hover:shadow-xl hover:-translate-y-0.5"
                                            >
                                                <FiSend size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </motion.div>
            </div>
        </AnimatePresence>,
        document.body
    );
}