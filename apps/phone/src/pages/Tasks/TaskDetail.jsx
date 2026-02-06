import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import Api from '../../api/Api';
import moment from 'moment';

const { width } = Dimensions.get('window');

// --- THEME CONSTANTS ---
const THEME = {
    glass: 'rgba(255, 255, 255, 0.75)',
    glassBorder: 'rgba(255, 255, 255, 0.9)',
    textDark: '#1e1b4b', // Indigo 950
    textMedium: '#4338ca', // Indigo 700
    textLight: '#818cf8', // Indigo 400
    accentStart: '#818cf8', // Periwinkle
    accentEnd: '#c084fc',   // Soft Purple
    successStart: '#34d399',
    successEnd: '#059669',
    grayStart: '#94a3b8',
    grayEnd: '#64748b',
};

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        <LinearGradient colors={['#eef2ff', '#e0e7ff', '#fae8ff']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        <View style={[styles.blob, { backgroundColor: '#818cf8', top: -100, left: -100, width: 400, height: 400, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#c084fc', bottom: 200, right: -120, width: 350, height: 350, opacity: 0.12 }]} />
        <View style={[styles.blob, { backgroundColor: '#60a5fa', bottom: -50, left: -50, width: 300, height: 300, opacity: 0.1 }]} />
    </View>
);

const GlassContainer = ({ children, style }) => (
    <View style={[styles.glassCard, style]}>
        {children}
    </View>
);

export default function TaskDetail({ route, navigation }) {
    const { task: initialTask } = route.params;
    const { userInfo } = useSelector(state => state.user) || {};
    const insets = useSafeAreaInsets();
    const [task, setTask] = useState(initialTask);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [loadingComments, setLoadingComments] = useState(true);
    const [statusLoading, setStatusLoading] = useState(false);

    useEffect(() => {
        fetchComments();
    }, []);

    const fetchComments = async () => {
        try {
            const res = await Api.get(`/tasks/${task.id}/comments`);
            if (res.data && res.data.success) {
                setComments(res.data.data);
            }
        } catch (error) {
            console.error("Fetch Comments Error:", error);
        } finally {
            setLoadingComments(false);
        }
    };

    const updateStatus = async (newStatus) => {
        setStatusLoading(true);
        try {
            const res = await Api.patch(`/tasks/${task.id}/status`, { status: newStatus });
            if (res.data && res.data.success) {
                setTask({ ...task, status: newStatus });
            }
        } catch (error) {
            Alert.alert("Error", "Failed to update status.");
        } finally {
            setStatusLoading(false);
        }
    };

    const postComment = async () => {
        if (!newComment.trim()) return;
        try {
            const res = await Api.post(`/tasks/${task.id}/comments`, { content: newComment });
            if (res.data && res.data.success) {
                setComments([...comments, res.data.data]);
                setNewComment('');
            }
        } catch (error) {
            Alert.alert("Error", "Failed to post comment.");
        }
    };

    const getStatusColor = (s) => {
        switch (s) {
            case 'Done': return THEME.successStart;
            case 'In Progress': return '#f59e0b';
            default: return THEME.textLight;
        }
    };

    const getStatusActions = () => {
        const s = task.status;
        if (s === "To Do") {
            return (
                <TouchableOpacity style={styles.actionBtnWrapper} onPress={() => updateStatus("In Progress")}>
                    <LinearGradient colors={[THEME.accentStart, THEME.accentEnd]} style={styles.actionBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                        <Text style={styles.actionText}>Start Task</Text>
                        <Feather name="play" size={18} color="white" />
                    </LinearGradient>
                </TouchableOpacity>
            );
        }
        if (s === "In Progress") {
            return (
                <View style={{ flexDirection: 'row', gap: 12 }}>
                    <TouchableOpacity style={[styles.actionBtnWrapper, { flex: 1 }]} onPress={() => updateStatus("To Do")}>
                        <LinearGradient colors={['#cbd5e1', '#94a3b8']} style={styles.actionBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                            <Feather name="arrow-left" size={18} color="white" />
                            <Text style={styles.actionText}>To Todo</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionBtnWrapper, { flex: 1.5 }]} onPress={() => updateStatus("Done")}>
                        <LinearGradient colors={[THEME.successStart, THEME.successEnd]} style={styles.actionBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                            <Text style={styles.actionText}>Complete</Text>
                            <Feather name="check-circle" size={18} color="white" />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            );
        }
        if (s === "Done") {
            return (
                <TouchableOpacity style={styles.actionBtnWrapper} onPress={() => updateStatus("In Progress")}>
                    <LinearGradient colors={[THEME.accentStart, THEME.accentEnd]} style={styles.actionBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                        <Text style={styles.actionText}>Reopen Task</Text>
                        <Feather name="rotate-ccw" size={18} color="white" />
                    </LinearGradient>
                </TouchableOpacity>
            );
        }
        return null;
    };

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.glassIconBtn}>
                    <Feather name="arrow-left" size={24} color={THEME.textDark} />
                </TouchableOpacity>

                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Details</Text>
                    <View style={styles.statusBadge}>
                        <View style={[styles.statusDot, { backgroundColor: getStatusColor(task.status) }]} />
                        <Text style={[styles.statusText, { color: getStatusColor(task.status) }]}>{task.status}</Text>
                    </View>
                </View>

                <TouchableOpacity
                    onPress={() => {
                        const isCreator = userInfo?.id === task.created_by_id;
                        if (isCreator) {
                            Alert.alert("Options", "Choose an action", [
                                { text: "Edit Task", onPress: () => navigation.navigate("CreateTask", { task }) },
                                { text: "Cancel", style: "cancel" }
                            ]);
                        } else {
                            Alert.alert("Info", "Only the task creator can edit details.");
                        }
                    }}
                    style={styles.glassIconBtn}
                >
                    <Feather name="more-horizontal" size={24} color={THEME.textDark} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

                {/* Main Glass Card */}
                <GlassContainer style={styles.mainCard}>
                    {/* Meta Row */}
                    <View style={styles.metaRow}>
                        <View style={[styles.metaPill, { backgroundColor: '#fef3c7' }]}>
                            <Feather name="flag" size={12} color="#d97706" />
                            <Text style={[styles.metaText, { color: '#d97706' }]}>{task.priority}</Text>
                        </View>
                        <View style={[styles.metaPill, { backgroundColor: '#e0e7ff' }]}>
                            <Feather name="calendar" size={12} color={THEME.textMedium} />
                            <Text style={[styles.metaText, { color: THEME.textMedium }]}>
                                {task.due_date ? moment(task.due_date).format('MMM Do') : 'No Date'}
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.title}>{task.title}</Text>

                    {/* Description */}
                    <Text style={styles.descriptionLabel}>DESCRIPTION</Text>
                    <Text style={styles.description}>{task.description || "No additional details provided for this task."}</Text>

                    {/* Divider */}
                    <View style={styles.divider} />

                    {/* People Section */}
                    <View style={styles.peopleContainer}>
                        <View style={styles.personBlock}>
                            <Text style={styles.personLabel}>ASSIGNED TO</Text>
                            <View style={styles.personRow}>
                                <LinearGradient colors={[THEME.accentStart, THEME.accentEnd]} style={styles.avatar}>
                                    <Text style={styles.avatarText}>{task.assignee_name?.[0] || '?'}</Text>
                                </LinearGradient>
                                <Text style={styles.personName}>{task.assignee_name || "Unassigned"}</Text>
                            </View>
                        </View>

                        <View style={styles.verticalDivider} />

                        <View style={styles.personBlock}>
                            <Text style={styles.personLabel}>CREATED BY</Text>
                            <View style={styles.personRow}>
                                <View style={[styles.avatar, { backgroundColor: '#f1f5f9' }]}>
                                    <Text style={[styles.avatarText, { color: '#64748b' }]}>{task.creator_name?.[0] || '?'}</Text>
                                </View>
                                <Text style={styles.personName}>{task.creator_name || "System"}</Text>
                            </View>
                        </View>
                    </View>
                </GlassContainer>

                {/* Status Actions */}
                <View style={styles.actionsContainer}>
                    {statusLoading ? <ActivityIndicator color={THEME.accentStart} /> : getStatusActions()}
                </View>

                {/* Comments Section */}
                <View style={styles.commentHeader}>
                    <Text style={styles.sectionTitle}>Discussion</Text>
                    <View style={styles.countBadge}>
                        <Text style={styles.countText}>{comments.length}</Text>
                    </View>
                </View>

                <View style={styles.commentsList}>
                    {comments.map((c, index) => (
                        <GlassContainer key={c.id || index} style={styles.commentItem}>
                            <View style={styles.commentHeaderRow}>
                                <View style={styles.commentUserRow}>
                                    <LinearGradient colors={['#e0e7ff', '#ede9fe']} style={styles.commentAvatar}>
                                        <Text style={styles.commentAvatarText}>{c.user_name ? c.user_name[0] : 'U'}</Text>
                                    </LinearGradient>
                                    <Text style={styles.commentUser}>{c.user_name}</Text>
                                </View>
                                <Text style={styles.commentTime}>{moment(c.created_at).fromNow(true)}</Text>
                            </View>
                            <Text style={styles.commentText}>{c.content}</Text>
                        </GlassContainer>
                    ))}
                    <View style={{ height: 100 }} />
                </View>
            </ScrollView>

            {/* Floating Input Bar */}
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
            >
                <View style={[styles.inputContainer, { paddingBottom: insets.bottom + 12 }]}>
                    <GlassContainer style={styles.glassInputBar}>
                        <TextInput
                            style={styles.input}
                            placeholder="Write a comment..."
                            value={newComment}
                            onChangeText={setNewComment}
                            placeholderTextColor="#94a3b8"
                        />
                        <TouchableOpacity
                            onPress={postComment}
                            disabled={!newComment.trim()}
                            style={[styles.sendBtn, !newComment.trim() && { opacity: 0.5 }]}
                        >
                            <LinearGradient
                                colors={[THEME.accentStart, THEME.accentEnd]}
                                style={StyleSheet.absoluteFill}
                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                            />
                            <Feather name="arrow-up" size={20} color="white" />
                        </TouchableOpacity>
                    </GlassContainer>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    blob: { position: 'absolute', borderRadius: 999, transform: [{ scale: 1.2 }] },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 15, zIndex: 10 },
    glassIconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
    headerCenter: { alignItems: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '800', color: THEME.textDark },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, backgroundColor: 'rgba(255,255,255,0.5)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 11, fontWeight: '700' },

    content: { padding: 24, paddingBottom: 0 },

    // Main Card
    glassCard: {
        backgroundColor: THEME.glass,
        borderRadius: 24,
        padding: 24,
        borderWidth: 1,
        borderColor: THEME.glassBorder,
        shadowColor: THEME.accentStart,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05,
        shadowRadius: 16,
        elevation: 2,
    },
    mainCard: { marginBottom: 24 },

    metaRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    metaPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
    metaText: { fontSize: 11, fontWeight: '700' },

    title: { fontSize: 22, fontWeight: '800', color: THEME.textDark, marginBottom: 20, lineHeight: 30 },

    descriptionLabel: { fontSize: 11, fontWeight: '800', color: '#94a3b8', letterSpacing: 1, marginBottom: 8 },
    description: { fontSize: 15, color: '#475569', lineHeight: 24 },

    divider: { height: 1, backgroundColor: '#f1f5f9', marginVertical: 20 },

    // People
    peopleContainer: { flexDirection: 'row', justifyContent: 'space-between' },
    personBlock: { flex: 1 },
    personLabel: { fontSize: 10, fontWeight: '800', color: '#94a3b8', letterSpacing: 0.5, marginBottom: 8 },
    personRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 32, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 12, fontWeight: '700', color: 'white' },
    personName: { fontSize: 13, fontWeight: '600', color: THEME.textDark, flex: 1 },
    verticalDivider: { width: 1, backgroundColor: '#f1f5f9', marginHorizontal: 15 },

    // Actions
    actionsContainer: { marginBottom: 30 },
    actionBtnWrapper: { shadowColor: THEME.accentStart, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 6 },
    actionBtn: { flexDirection: 'row', paddingVertical: 16, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 10 },
    actionText: { color: 'white', fontWeight: '700', fontSize: 16 },

    // Comments
    commentHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16, paddingHorizontal: 4 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: THEME.textDark },
    countBadge: { backgroundColor: '#e0e7ff', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
    countText: { fontSize: 12, fontWeight: '700', color: THEME.textMedium },

    commentsList: { gap: 12 },
    commentItem: { padding: 16, borderRadius: 20 },
    commentHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    commentUserRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    commentAvatar: { width: 24, height: 24, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    commentAvatarText: { fontSize: 10, fontWeight: '700', color: THEME.textMedium },
    commentUser: { fontWeight: '700', color: THEME.textDark, fontSize: 13 },
    commentTime: { fontSize: 10, color: '#94a3b8' },
    commentText: { fontSize: 14, color: '#475569', lineHeight: 20 },

    // Input Bar
    inputContainer: { paddingHorizontal: 20 },
    glassInputBar: { flexDirection: 'row', padding: 8, paddingLeft: 16, alignItems: 'center', borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.9)' },
    input: { flex: 1, fontSize: 15, color: THEME.textDark, height: 40 },
    sendBtn: { width: 40, height: 40, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});