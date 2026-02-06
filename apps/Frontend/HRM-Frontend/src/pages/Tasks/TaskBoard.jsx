// src/pages/Tasks/TaskBoard.jsx
import React, { useState, useEffect } from 'react';
import { DragDropContext } from '@hello-pangea/dnd';
import Api from '../../Api';
import TaskColumn from './TaskColumn';
import TaskModal from './TaskModal';
import { FiPlus, FiRefreshCw, FiGrid } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

// Defined columns
const COLUMNS = {
    "To Do": { id: "To Do", title: "To Do", bg: "bg-slate-50", text: "text-slate-600", accent: "bg-slate-200" },
    "In Progress": { id: "In Progress", title: "In Progress", bg: "bg-blue-50", text: "text-blue-600", accent: "bg-blue-200" },
    "Review": { id: "Review", title: "In Review", bg: "bg-purple-50", text: "text-purple-600", accent: "bg-purple-200" },
    "Done": { id: "Done", title: "Done", bg: "bg-emerald-50", text: "text-emerald-600", accent: "bg-emerald-200" }
};

export default function TaskBoard() {
    const [tasks, setTasks] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [tasksRes, empsRes, userRes] = await Promise.all([
                Api.get('/api/v1/tasks'),
                Api.get('/api/v1/employees?size=1000'),
                Api.get('/api/v1/auth/me')
            ]);
            if (tasksRes.data.success) setTasks(tasksRes.data.data);
            if (empsRes.data.success) {
                const items = empsRes.data.data.items || empsRes.data.data;
                setEmployees(Array.isArray(items) ? items : []);
            }
            if (userRes.data.success) setCurrentUser(userRes.data.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load tasks");
        } finally {
            setLoading(false);
        }
    };

    const onDragEnd = async (result) => {
        const { destination, source, draggableId } = result;
        if (!destination) return;
        if (destination.droppableId === source.droppableId && destination.index === source.index) return;

        const newStatus = destination.droppableId;
        const taskIndex = tasks.findIndex(t => String(t.id) === draggableId);
        if (taskIndex === -1) return;

        const updatedTasks = [...tasks];
        const task = { ...updatedTasks[taskIndex], status: newStatus };
        updatedTasks[taskIndex] = task;
        setTasks(updatedTasks);

        try {
            await Api.patch(`/api/v1/tasks/${task.id}/status`, { status: newStatus });
        } catch (err) {
            console.error(err);
            toast.error("Failed to update status");
            fetchData();
        }
    };

    const handleCreate = async (data) => {
        try {
            const res = await Api.post('/api/v1/tasks', data);
            if (res.data.success) {
                setTasks([res.data.data, ...tasks]);
                setIsModalOpen(false);
                toast.success("Task created");
            }
        } catch (err) {
            toast.error(err.response?.data?.error?.message || "Failed to create task");
        }
    };

    const handleUpdate = async (id, data) => {
        try {
            const res = await Api.put(`/api/v1/tasks/${id}`, data);
            if (res.data.success) {
                setTasks(tasks.map(t => t.id === id ? res.data.data : t));
                setIsModalOpen(false);
                setEditingTask(null);
                toast.success("Task updated");
            }
        } catch (err) {
            toast.error("Failed to update task");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this task?")) return;
        try {
            await Api.delete(`/api/v1/tasks/${id}`);
            setTasks(tasks.filter(t => t.id !== id));
            setIsModalOpen(false);
            setEditingTask(null);
            toast.success("Task deleted");
        } catch (err) {
            toast.error("Failed to delete task");
        }
    };

    const openCreate = () => {
        setEditingTask(null);
        setIsModalOpen(true);
    };

    const openEdit = (task) => {
        setEditingTask(task);
        setIsModalOpen(true);
    };

    return (
        <div className="h-screen flex flex-col bg-slate-50 relative font-sans text-slate-800 overflow-hidden">

            {/* Ambient Background */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-200/30 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-purple-200/30 rounded-full blur-[120px]" />
            </div>

            <div className="relative z-10 flex flex-col h-full">
                {/* Header Toolbar */}
                <div className="px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 flex-shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="p-3.5 bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-2xl shadow-lg shadow-indigo-200">
                            <FiGrid size={24} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-800 tracking-tight">Project Board</h1>
                            <p className="text-slate-500 font-medium">Manage tasks and track progress</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={fetchData}
                            className={`p-3 bg-white/60 hover:bg-white border border-white/60 rounded-xl text-slate-500 hover:text-indigo-600 hover:shadow-md transition-all backdrop-blur-sm ${loading ? 'animate-spin text-indigo-500' : ''}`}
                        >
                            <FiRefreshCw size={20} />
                        </button>

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={openCreate}
                            className="flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-6 py-3 rounded-xl shadow-lg shadow-slate-300 font-bold transition-all"
                        >
                            <FiPlus size={18} />
                            <span>Create Task</span>
                        </motion.button>
                    </div>
                </div>

                {/* Kanban Board Area */}
                <div className="flex-1 min-h-0 px-8 pb-8 w-full overflow-x-auto">
                    <DragDropContext onDragEnd={onDragEnd}>
                        <div className="flex h-full gap-6 min-w-[1000px]"> {/* Ensure min width for columns */}
                            {Object.values(COLUMNS).map((col) => (
                                <div key={col.id} className="flex-1 min-w-[280px] h-full flex flex-col">
                                    <TaskColumn
                                        column={col}
                                        tasks={tasks.filter(t => t.status === col.id)}
                                        onAddTask={openCreate}
                                        onTaskClick={openEdit}
                                    />
                                </div>
                            ))}
                        </div>
                    </DragDropContext>
                </div>
            </div>

            {/* Task Modal */}
            {isModalOpen && (
                <TaskModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSubmit={editingTask ? (data) => handleUpdate(editingTask.id, data) : handleCreate}
                    task={editingTask}
                    employees={employees}
                    currentUser={currentUser}
                    onDelete={editingTask ? () => handleDelete(editingTask.id) : null}
                />
            )}
        </div>
    );
};