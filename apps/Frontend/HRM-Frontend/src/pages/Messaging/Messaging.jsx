// src/pages/Messaging/Messaging.jsx
import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import Api from "../../Api";
import {
    FiMessageSquare,
    FiSend,
    FiSearch,
    FiCheck,
    FiCheckCircle,
    FiMoreVertical,
    FiMenu,
    FiX,
    FiSmile,
    FiPhone,
    FiVideo,
    FiPaperclip,
    FiImage
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";

const Messaging = () => {
    // --- State (Logic Preserved 100%) ---
    const [socket, setSocket] = useState(null);
    const [connected, setConnected] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(null);

    const [conversations, setConversations] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);

    const [newMessage, setNewMessage] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [typingUsers, setTypingUsers] = useState({});

    // Mobile toggle
    const [showSidebar, setShowSidebar] = useState(true);

    // --- Refs ---
    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const selectedConversationRef = useRef(null);

    // --- 1. Initial Data Fetching ---
    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const userRes = await Api.get("/api/v1/auth/me");
                if (userRes.data.success) setCurrentUserId(userRes.data.data.id);

                const usersRes = await Api.get("/api/v1/chat/users");
                if (usersRes.data.success) setUsers(usersRes.data.data);

                await fetchConversations();
            } catch (e) {
                console.error("Init Error", e);
            } finally {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, []);

    useEffect(() => {
        selectedConversationRef.current = selectedConversation;
    }, [selectedConversation]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // --- Polling Backup (Simulation of Real-time) ---
    useEffect(() => {
        if (!selectedConversation) return;

        const interval = setInterval(() => {
            fetchMessages(selectedConversation.id);
        }, 3000); // Poll every 3 seconds

        return () => clearInterval(interval);
    }, [selectedConversation]);

    // --- 2. Socket Logic ---
    useEffect(() => {
        if (!currentUserId) return;

        const newSocket = io({
            path: "/socket.io",
            transports: ["polling", "websocket"],
        });

        newSocket.on("connect", () => {
            setConnected(true);
            newSocket.emit("authenticate", { user_id: currentUserId });
        });

        newSocket.on("disconnect", () => setConnected(false));

        newSocket.on("new_message", (message) => {
            const currentConv = selectedConversationRef.current;
            if (currentConv && message.conversation_id === currentConv.id) {
                setMessages((prev) => [...prev, message]);
            }
            fetchConversations();
        });

        newSocket.on("typing", (data) => {
            if (data.user_id !== currentUserId) {
                setTypingUsers((prev) => ({
                    ...prev,
                    [data.conversation_id]: data.is_typing ? data.user_id : null,
                }));
            }
        });

        newSocket.on("user_online", (data) => {
            setUsers((prev) =>
                prev.map((u) => (u.id === data.user_id ? { ...u, online: true } : u))
            );
        });

        newSocket.on("user_offline", (data) => {
            setUsers((prev) =>
                prev.map((u) => (u.id === data.user_id ? { ...u, online: false } : u))
            );
        });

        setSocket(newSocket);
        return () => newSocket.disconnect();
    }, [currentUserId]);

    // --- 3. API Actions ---
    const fetchConversations = async () => {
        try {
            const res = await Api.get("/api/v1/chat/conversations");
            if (res.data.success) setConversations(res.data.data);
        } catch (e) {
            console.error(e);
        }
    };

    const fetchMessages = async (conversationId) => {
        try {
            const res = await Api.get(
                `/api/v1/chat/conversations/${conversationId}/messages`
            );
            if (res.data.success) {
                setMessages(res.data.data);
                if (socket)
                    socket.emit("join_conversation", { conversation_id: conversationId });
            }
        } catch (e) {
            console.error(e);
        }
    };

    const startConversation = async (userId) => {
        try {
            const res = await Api.post("/api/v1/chat/conversations", {
                recipient_id: userId,
            });
            if (res.data.success) {
                const conv = res.data.data;
                setSelectedConversation(conv);
                fetchMessages(conv.id);
                fetchConversations();
                setShowSidebar(false);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const sendMessage = () => {
        if (!newMessage.trim() || !selectedConversation || !socket) return;
        socket.emit("send_message", {
            user_id: currentUserId,
            conversation_id: selectedConversation.id,
            content: newMessage.trim(),
        });
        setNewMessage("");
    };

    const handleTyping = (e) => {
        setNewMessage(e.target.value);
        if (socket && selectedConversation) {
            socket.emit("typing", {
                user_id: currentUserId,
                conversation_id: selectedConversation.id,
                is_typing: true,
            });
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = setTimeout(() => {
                socket.emit("typing", {
                    user_id: currentUserId,
                    conversation_id: selectedConversation.id,
                    is_typing: false,
                });
            }, 2000);
        }
    };

    // --- 4. Filtering & Formatters ---
    const filteredUsers = users.filter(
        (u) =>
            u.id !== currentUserId &&
            (u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                u.email?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const formatTime = (dateString) => {
        return new Date(dateString).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // --- RENDER ---
    return (
        <div className="h-[calc(100vh-64px)] w-full flex font-sans overflow-hidden bg-slate-50 relative p-4 lg:p-6 gap-6">

            {/* --- Ambient Background (Periwinkle Theme) --- */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] bg-indigo-200/40 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-violet-200/40 rounded-full blur-[120px]" />
            </div>

            {/* --- MAIN GLASS CONTAINER --- */}
            <div className="flex-1 flex bg-white/60 backdrop-blur-2xl rounded-[40px] border border-white/60 shadow-2xl shadow-indigo-100/40 overflow-hidden relative z-10">

                {/* --- LEFT PANEL: Sidebar --- */}
                <div
                    className={`${showSidebar ? "translate-x-0 opacity-100" : "-translate-x-full opacity-0 pointer-events-none absolute z-20 h-full w-full"
                        } md:opacity-100 md:pointer-events-auto md:translate-x-0 md:relative w-full md:w-[380px] flex flex-col transition-all duration-500 border-r border-white/40 bg-white/30`}
                >
                    {/* Sidebar Header */}
                    <div className="p-6 pb-2">
                        <div className="flex justify-between items-center mb-6">
                            <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center text-white text-lg shadow-lg shadow-indigo-500/20">
                                    <FiMessageSquare />
                                </div>
                                Messages
                            </h1>

                            <div className="flex gap-2">
                                <button className="p-2 hover:bg-white/50 rounded-xl text-slate-400 hover:text-indigo-600 transition-colors">
                                    <FiMoreVertical size={20} />
                                </button>
                                <button
                                    onClick={() => setShowSidebar(false)}
                                    className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
                                >
                                    <FiX size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Glass Search Input */}
                        <div className="relative group mb-4">
                            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                            <input
                                type="text"
                                placeholder="Search people..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-4 py-3.5 bg-white/40 border border-white/50 focus:border-indigo-300 rounded-2xl text-sm font-bold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:bg-white/80 transition-all shadow-sm"
                            />
                        </div>
                    </div>

                    {/* Conversation List */}
                    <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2 custom-scrollbar">
                        {conversations.map((conv) => {
                            const otherUser = conv.participants.find((p) => p.id !== currentUserId) || {};
                            const isSelected = selectedConversation?.id === conv.id;

                            return (
                                <motion.div
                                    key={conv.id}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    onClick={() => {
                                        setSelectedConversation(conv);
                                        fetchMessages(conv.id);
                                        setShowSidebar(false);
                                    }}
                                    className={`p-3.5 rounded-[20px] cursor-pointer transition-all border relative group ${isSelected
                                        ? "bg-indigo-50/80 border-indigo-100 shadow-sm"
                                        : "bg-transparent border-transparent hover:bg-white/50"
                                        }`}
                                >
                                    {isSelected && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-indigo-500 rounded-r-full"></div>}

                                    <div className="flex items-center gap-4 relative z-10">
                                        <div className="relative">
                                            <div className={`w-12 h-12 rounded-[18px] flex items-center justify-center text-sm font-black shadow-sm transition-colors ${isSelected ? "bg-indigo-500 text-white" : "bg-white text-slate-600"
                                                }`}>
                                                {otherUser.name?.charAt(0)}
                                            </div>
                                            {otherUser.online && (
                                                <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 border-2 border-white rounded-full"></span>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-center mb-1">
                                                <h4 className={`font-bold text-sm truncate ${isSelected ? "text-indigo-900" : "text-slate-800"}`}>
                                                    {otherUser.name}
                                                </h4>
                                                {conv.last_message && (
                                                    <span className={`text-[10px] font-bold ${isSelected ? "text-indigo-400" : "text-slate-400"}`}>
                                                        {formatTime(conv.last_message.created_at)}
                                                    </span>
                                                )}
                                            </div>
                                            <p className={`text-xs truncate font-medium ${isSelected ? "text-indigo-500" : "text-slate-500"}`}>
                                                {conv.last_message?.content || "Tap to chat"}
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}

                        {/* Directory (Search Results) */}
                        {searchTerm && (
                            <div className="mt-4">
                                <div className="px-2 py-3">
                                    <p className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">
                                        Directory
                                    </p>
                                </div>
                                {filteredUsers.length === 0 ? (
                                    <div className="text-center py-4 text-slate-400 text-xs font-bold">No Match found</div>
                                ) : (
                                    filteredUsers.map((user) => (
                                        <div
                                            key={user.id}
                                            onClick={() => startConversation(user.id)}
                                            className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/60 cursor-pointer transition-all border border-transparent hover:border-white"
                                        >
                                            <div className="w-10 h-10 bg-white rounded-[14px] flex items-center justify-center text-indigo-500 font-bold text-xs shadow-sm">
                                                {user.name?.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-700">{user.name}</p>
                                                <p className="text-[10px] text-slate-400 uppercase font-bold">{user.designation || "Employee"}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* --- RIGHT PANEL: Chat Area --- */}
                <div className="flex-1 flex flex-col bg-slate-50/30 relative z-10 w-full backdrop-blur-sm">

                    {/* Mobile Header Overlay */}
                    <div className="md:hidden p-4 flex items-center bg-white/80 backdrop-blur-md border-b border-white/50 sticky top-0 z-20">
                        <button
                            onClick={() => setShowSidebar(true)}
                            className="p-2 mr-2 -ml-2 text-slate-600 rounded-lg hover:bg-slate-100"
                        >
                            <FiMenu size={24} />
                        </button>
                        <span className="font-bold text-slate-800">Messages</span>
                    </div>

                    {selectedConversation ? (
                        <>
                            {/* Chat Header (Glass Bar) */}
                            <div className="h-[88px] border-b border-white/40 flex items-center justify-between px-8 bg-white/40 backdrop-blur-xl sticky top-0 z-10">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <div className="w-12 h-12 bg-white rounded-[18px] flex items-center justify-center text-indigo-600 font-black text-lg shadow-md shadow-indigo-100 border border-white">
                                            {selectedConversation.participants[0]?.name?.charAt(0)}
                                        </div>
                                        {selectedConversation.participants[0]?.online && (
                                            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 bg-emerald-500 border-[3px] border-white rounded-full"></span>
                                        )}
                                    </div>
                                    <div>
                                        <h2 className="font-bold text-slate-800 text-lg leading-tight">
                                            {selectedConversation.participants[0]?.name}
                                        </h2>
                                        <div className="flex items-center gap-2 text-xs font-medium mt-0.5">
                                            {typingUsers[selectedConversation.id] ? (
                                                <span className="text-indigo-500 font-bold animate-pulse flex items-center gap-1">
                                                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span> Typing...
                                                </span>
                                            ) : selectedConversation.participants[0]?.online ? (
                                                <span className="text-emerald-600 bg-emerald-50/80 px-2 py-0.5 rounded-md font-bold">Online</span>
                                            ) : (
                                                <span className="text-slate-400">Offline</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button className="w-10 h-10 flex items-center justify-center bg-white/50 hover:bg-white rounded-xl text-slate-400 hover:text-indigo-500 transition-all shadow-sm">
                                        <FiPhone size={18} />
                                    </button>
                                    <button className="w-10 h-10 flex items-center justify-center bg-white/50 hover:bg-white rounded-xl text-slate-400 hover:text-indigo-500 transition-all shadow-sm">
                                        <FiVideo size={18} />
                                    </button>
                                </div>
                            </div>

                            {/* Messages Area */}
                            <div className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 custom-scrollbar">
                                {messages.map((msg, idx) => {
                                    const isMe = msg.sender_id === currentUserId;
                                    const isFirst = idx === 0 || messages[idx - 1].sender_id !== msg.sender_id;

                                    return (
                                        <motion.div
                                            key={idx}
                                            initial={{ opacity: 0, y: 20, scale: 0.9 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            transition={{ type: "spring", stiffness: 200, damping: 20 }}
                                            className={`flex w-full ${isMe ? "justify-end" : "justify-start"}`}
                                        >
                                            {!isMe && (
                                                <div className={`w-8 h-8 rounded-xl flex-shrink-0 mr-3 self-end mb-1 flex items-center justify-center text-[10px] font-black text-indigo-500 bg-white shadow-sm border border-indigo-50 ${!isFirst ? 'opacity-0' : ''}`}>
                                                    {selectedConversation.participants[0]?.name?.charAt(0)}
                                                </div>
                                            )}

                                            <div className={`max-w-[75%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                                                <div
                                                    className={`px-6 py-3.5 text-sm font-medium leading-relaxed shadow-sm backdrop-blur-sm ${isMe
                                                        ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white rounded-[24px] rounded-br-md shadow-indigo-200/50"
                                                        : "bg-white/80 text-slate-700 border border-white rounded-[24px] rounded-bl-md shadow-sm"
                                                        }`}
                                                >
                                                    {msg.content}
                                                </div>
                                                <div className="flex items-center gap-1 mt-1.5 px-2 opacity-70">
                                                    <span className="text-[10px] font-bold text-slate-400">
                                                        {formatTime(msg.created_at)}
                                                    </span>
                                                    {isMe && (
                                                        msg.read_at ? <FiCheckCircle size={12} className="text-emerald-500" /> : <FiCheck size={12} className="text-slate-400" />
                                                    )}
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input Area (Floating Capsule) */}
                            <div className="p-6 bg-transparent">
                                <div className="flex items-end gap-3 bg-white/70 backdrop-blur-xl p-2.5 rounded-[32px] shadow-lg shadow-indigo-100/30 border border-white ring-4 ring-white/30 focus-within:ring-indigo-100 transition-all">

                                    {/* Attach Button */}
                                    <button className="p-3 bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all">
                                        <FiPaperclip size={20} />
                                    </button>

                                    <div className="flex-1 py-2.5">
                                        <textarea
                                            value={newMessage}
                                            onChange={handleTyping}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" && !e.shiftKey) {
                                                    e.preventDefault();
                                                    sendMessage();
                                                }
                                            }}
                                            placeholder="Type a message..."
                                            rows={1}
                                            style={{ minHeight: '24px', maxHeight: '120px' }}
                                            className="w-full bg-transparent text-slate-700 font-medium placeholder:text-slate-400/80 focus:outline-none px-2 resize-none text-sm custom-scrollbar leading-relaxed"
                                        />
                                    </div>

                                    {/* Actions */}
                                    <div className="flex gap-2">
                                        <button className="p-3 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-full transition-all">
                                            <FiSmile size={20} />
                                        </button>
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={sendMessage}
                                            disabled={!newMessage.trim()}
                                            className="p-3 bg-indigo-600 text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 shadow-lg shadow-indigo-300/50 transition-all"
                                        >
                                            <FiSend size={18} className={newMessage.trim() ? "ml-0.5" : ""} />
                                        </motion.button>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        /* Empty State */
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                            <div className="w-32 h-32 bg-white/50 rounded-[40px] flex items-center justify-center mb-8 shadow-xl shadow-indigo-100 border border-white relative overflow-hidden group">
                                <div className="absolute inset-0 bg-gradient-to-tr from-indigo-100/50 to-violet-100/50 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                                <FiMessageSquare size={48} className="text-indigo-300 relative z-10" />
                            </div>
                            <h2 className="text-3xl font-black text-slate-800 mb-3 tracking-tight">
                                Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-violet-500">Hub</span>
                            </h2>
                            <p className="text-slate-500 font-medium text-base max-w-xs mx-auto">
                                Select a conversation from the left to start messaging your team.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Messaging;