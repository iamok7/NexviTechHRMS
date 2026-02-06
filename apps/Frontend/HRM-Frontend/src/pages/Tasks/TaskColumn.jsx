// src/pages/Tasks/TaskColumn.jsx
import React from 'react';
import { Droppable } from '@hello-pangea/dnd';
import TaskCard from './TaskCard';
import { FiPlus } from 'react-icons/fi';

export default function TaskColumn({ column, tasks, onAddTask, onTaskClick }) {
    return (
        <div className="flex flex-col flex-1 min-w-0 h-full">

            {/* Header */}
            <div className="px-2 py-4 flex justify-between items-center mb-2">
                <div className="flex items-center gap-2.5">
                    <div className={`w-2 h-2 rounded-full ${column.id === 'To Do' ? 'bg-slate-400' : column.id === 'In Progress' ? 'bg-blue-500' : column.id === 'Review' ? 'bg-purple-500' : 'bg-emerald-500'}`}></div>
                    <h2 className="font-bold text-sm text-slate-700 uppercase tracking-widest whitespace-nowrap">
                        {column.title}
                    </h2>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100">
                        {tasks.length}
                    </span>
                </div>

                {column.id === 'To Do' && (
                    <button
                        onClick={onAddTask}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors"
                    >
                        <FiPlus size={16} />
                    </button>
                )}
            </div>

            {/* Droppable Area */}
            <Droppable droppableId={column.id}>
                {(provided, snapshot) => (
                    <div
                        {...provided.droppableProps}
                        ref={provided.innerRef}
                        className={`
                            flex-1 flex flex-col gap-3 overflow-y-auto custom-scrollbar px-2 pb-4 pt-2
                            transition-all duration-300 rounded-2xl
                            ${snapshot.isDraggingOver ? 'bg-indigo-50/50 ring-2 ring-indigo-100' : 'bg-slate-50/30'}
                        `}
                    >
                        {tasks.map((task, index) => (
                            <TaskCard
                                key={task.id}
                                task={task}
                                index={index}
                                onClick={() => onTaskClick(task)}
                            />
                        ))}
                        {provided.placeholder}
                    </div>
                )}
            </Droppable>
        </div>
    );
}