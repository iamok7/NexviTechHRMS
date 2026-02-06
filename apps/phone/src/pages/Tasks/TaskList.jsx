import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, RefreshControl, Dimensions, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { BlurView } from 'expo-blur'; // Ensure expo-blur is installed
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
    success: '#34d399',
    warning: '#fbbf24',
    danger: '#f87171',
};

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        <LinearGradient colors={['#eef2ff', '#e0e7ff', '#fae8ff']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        <View style={[styles.blob, { backgroundColor: '#818cf8', top: -150, right: -100, width: 450, height: 450, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#c084fc', bottom: 100, left: -120, width: 350, height: 350, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#60a5fa', bottom: -100, right: -50, width: 300, height: 300, opacity: 0.12 }]} />
    </View>
);

const STATUS_TABS = ["To Do", "In Progress", "Done"];

export default function TaskList({ navigation }) {
    const insets = useSafeAreaInsets();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState("To Do");

    const user = useSelector(state => state.user);

    useFocusEffect(
        useCallback(() => {
            fetchTasks();
        }, [])
    );

    const fetchTasks = async () => {
        try {
            const res = await Api.get('/tasks');
            if (res.data && res.data.success) {
                setTasks(res.data.data);
            }
        } catch (error) {
            console.error("Fetch Tasks Error:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        fetchTasks();
    };

    const getPriorityColors = (p) => {
        switch (p?.toLowerCase()) {
            case 'high': return { bg: '#fee2e2', text: '#ef4444' }; // Red
            case 'medium': return { bg: '#fef3c7', text: '#f59e0b' }; // Amber
            case 'low': return { bg: '#d1fae5', text: '#10b981' }; // Emerald
            default: return { bg: '#f1f5f9', text: '#64748b' };
        }
    };

    const filteredTasks = tasks.filter(t => {
        const s = t.status || "To Do";
        if (activeTab === "Done") return s === "Done" || s === "Completed";
        return s === activeTab;
    });

    const renderItem = ({ item }) => {
        const isAssignedToMe = user?.id && item.assignee_id === user.id;
        const priorityStyle = getPriorityColors(item.priority);
        const isOverdue = moment(item.due_date).isBefore(moment(), 'day') && item.status !== 'Done';

        return (
            <TouchableOpacity
                style={styles.cardContainer}
                activeOpacity={0.9}
                onPress={() => navigation.navigate('TaskDetail', { task: item })}
            >
                <View style={styles.glassCard}>
                    {/* Top Row: Priority & Date */}
                    <View style={styles.cardHeader}>
                        <View style={[styles.priorityBadge, { backgroundColor: priorityStyle.bg }]}>
                            <View style={[styles.priorityDot, { backgroundColor: priorityStyle.text }]} />
                            <Text style={[styles.priorityText, { color: priorityStyle.text }]}>
                                {item.priority?.toUpperCase()}
                            </Text>
                        </View>

                        {item.due_date && (
                            <View style={[styles.dateBadge, isOverdue && styles.overdueBadge]}>
                                <Feather name="calendar" size={10} color={isOverdue ? '#ef4444' : THEME.textLight} />
                                <Text style={[styles.dateText, isOverdue && { color: '#ef4444' }]}>
                                    {moment(item.due_date).format('MMM D')}
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* Title */}
                    <Text style={styles.taskTitle} numberOfLines={2}>{item.title}</Text>

                    {/* Bottom Row: Assignee & Meta */}
                    <View style={styles.cardFooter}>
                        <View style={styles.assigneeContainer}>
                            <LinearGradient
                                colors={isAssignedToMe ? [THEME.accentStart, THEME.accentEnd] : ['#e2e8f0', '#f1f5f9']}
                                style={styles.avatar}
                            >
                                <Text style={[styles.avatarText, isAssignedToMe && { color: 'white' }]}>
                                    {item.assignee_name ? item.assignee_name[0] : '?'}
                                </Text>
                            </LinearGradient>
                            <View>
                                <Text style={styles.assigneeLabel}>ASSIGNED TO</Text>
                                <Text style={styles.assigneeName} numberOfLines={1}>
                                    {isAssignedToMe ? 'You' : (item.assignee_name || 'Unassigned')}
                                </Text>
                            </View>
                        </View>

                        {/* Status / Arrow */}
                        <View style={styles.actionCircle}>
                            <Feather name="arrow-up-right" size={16} color={THEME.textLight} />
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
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
                <Text style={styles.headerTitle}>My Tasks</Text>
                <TouchableOpacity onPress={() => navigation.navigate('CreateTask')} style={styles.glassIconBtn}>
                    <LinearGradient
                        colors={[THEME.accentStart, THEME.accentEnd]}
                        style={StyleSheet.absoluteFill}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    />
                    <Feather name="plus" size={24} color="white" />
                </TouchableOpacity>
            </View>

            {/* Content */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={THEME.accentStart} />
                </View>
            ) : (
                <FlatList
                    data={filteredTasks}
                    renderItem={renderItem}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={[styles.listContent, { paddingBottom: 120 }]}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={THEME.accentStart} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIcon}>
                                <Feather name="layers" size={40} color="white" />
                            </View>
                            <Text style={styles.emptyText}>No tasks here</Text>
                            <Text style={styles.emptySubText}>Enjoy your free time!</Text>
                        </View>
                    }
                />
            )}

            {/* Floating Glass Dock (Bottom Tabs) */}
            <View style={[styles.dockContainer, { paddingBottom: insets.bottom + 10 }]}>
                <View style={styles.dockShadow}>
                    <BlurView intensity={Platform.OS === 'ios' ? 40 : 100} tint="light" style={styles.dock}>
                        {STATUS_TABS.map(tab => {
                            const isActive = activeTab === tab;
                            return (
                                <TouchableOpacity
                                    key={tab}
                                    style={styles.dockTab}
                                    onPress={() => setActiveTab(tab)}
                                    activeOpacity={0.8}
                                >
                                    {isActive && (
                                        <LinearGradient
                                            colors={[THEME.accentStart, THEME.accentEnd]}
                                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                            style={StyleSheet.absoluteFill}
                                        />
                                    )}
                                    <Text style={[styles.dockText, isActive && styles.dockTextActive]}>
                                        {tab}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </BlurView>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    blob: { position: 'absolute', borderRadius: 999, transform: [{ scale: 1.2 }] },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 20, zIndex: 10 },
    glassIconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
    headerTitle: { fontSize: 22, fontWeight: '800', color: THEME.textDark, letterSpacing: -0.5 },

    // List
    listContent: { padding: 24, paddingTop: 10 },

    // Glass Card
    cardContainer: { marginBottom: 16, shadowColor: THEME.accentStart, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 4 },
    glassCard: {
        backgroundColor: THEME.glass,
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: THEME.glassBorder,
    },

    // Card Internal
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    priorityBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, gap: 6 },
    priorityDot: { width: 6, height: 6, borderRadius: 3 },
    priorityText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

    dateBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(241, 245, 249, 0.5)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, gap: 4, borderWidth: 1, borderColor: 'white' },
    overdueBadge: { backgroundColor: '#fee2e2', borderColor: '#fecaca' },
    dateText: { fontSize: 11, fontWeight: '600', color: THEME.textLight },

    taskTitle: { fontSize: 17, fontWeight: '700', color: THEME.textDark, marginBottom: 16, lineHeight: 24 },

    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    assigneeContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 36, height: 36, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 14, fontWeight: '700', color: '#64748b' },
    assigneeLabel: { fontSize: 9, fontWeight: '800', color: '#94a3b8', letterSpacing: 0.5, marginBottom: 2 },
    assigneeName: { fontSize: 13, fontWeight: '600', color: THEME.textMedium, maxWidth: 150 },

    actionCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e2e8f0' },

    // Bottom Dock (Tabs)
    dockContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', pointerEvents: 'box-none' },
    dockShadow: { shadowColor: THEME.accentStart, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10, width: width * 0.85, borderRadius: 100 },
    dock: { flexDirection: 'row', borderRadius: 100, overflow: 'hidden', padding: 5, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: 'white' },
    dockTab: { flex: 1, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 100, overflow: 'hidden' },
    dockText: { fontWeight: '600', color: '#64748b', fontSize: 13 },
    dockTextActive: { color: 'white', fontWeight: '700' },

    // Empty State
    emptyState: { alignItems: 'center', marginTop: 80 },
    emptyIcon: { width: 80, height: 80, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: 'white' },
    emptyText: { fontSize: 18, fontWeight: '800', color: THEME.textDark },
    emptySubText: { fontSize: 14, color: THEME.textLight, marginTop: 4 },
});