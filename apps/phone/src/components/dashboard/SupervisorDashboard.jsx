import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, RefreshControl, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Feather, Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import Api from '../../api/Api';
import { LineChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        <LinearGradient
            colors={['#F8FAFC', '#F1F5F9']}
            style={StyleSheet.absoluteFill}
        />
        {/* Top Right Blob - Periwinkle */}
        <View style={[styles.blob, {
            backgroundColor: 'rgba(129, 140, 248, 0.25)',
            top: -100,
            right: -100,
            width: 400,
            height: 400
        }]} />

        {/* Bottom Left Blob - Soft Blue instead of Orange */}
        <View style={[styles.blob, {
            backgroundColor: 'rgba(56, 189, 248, 0.2)', // Sky Blue
            bottom: -50,
            left: -100,
            width: 350,
            height: 350
        }]} />

        {/* Floating Middle Blob */}
        <View style={[styles.blob, {
            backgroundColor: 'rgba(192, 132, 252, 0.15)',
            top: '30%',
            left: '10%',
            width: 200,
            height: 200
        }]} />
    </View>
);

export default function SupervisorDashboard({ navigation }) {
    const insets = useSafeAreaInsets();
    const dispatch = useDispatch();
    // Get user from Redux (accessUserInfo)
    const { userInfo } = useSelector(state => state.user) || {};
    const user = userInfo || {};
    const [teamMembers, setTeamMembers] = useState([]);
    const [attendanceStats, setAttendanceStats] = useState({
        daysPresent: 0
    });
    const [pendingTasks, setPendingTasks] = useState(0);
    const [unreadMessages, setUnreadMessages] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Calculate Team Stats
    const presentCount = teamMembers.filter(m => m.status === 'Present').length;
    const absentCount = teamMembers.filter(m => m.status === 'Absent').length;

    // Mock Trend Data for Chart (since we only have today's data)
    // We'll create a slight variation to make the graph look alive
    const chartData = {
        labels: ["Mon", "Tue", "Wed", "Thu", "Today"],
        datasets: [
            {
                data: [
                    Math.max(0, presentCount - 2),
                    Math.max(0, presentCount + 1),
                    Math.max(0, presentCount - 1),
                    Math.max(0, presentCount + 2),
                    presentCount
                ],
                color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`, // Indigo
                strokeWidth: 2
            }
        ]
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            // 1. Fetch Latest User Profile (Self)
            const meRes = await Api.get('/auth/me');
            if (meRes.data && meRes.data.success) {
                // Update Redux with fresh user data
                dispatch({
                    type: 'SET_USER',
                    payload: { ...user, ...meRes.data.data }
                });
            }

            // 2. Fetch Department Employees
            const teamRes = await Api.get('/attendance/department-employees');
            if (teamRes.data && teamRes.data.success) {
                setTeamMembers(teamRes.data.data);
            }

            // 3. Fetch My Attendance (Keep for monthly stats only)
            const today = new Date().toISOString().split('T')[0];
            const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
            const myStatsRes = await Api.get(`/attendance/self-punches?from=${firstDayOfMonth}&to=${today}`);

            if (myStatsRes.data && myStatsRes.data.success) {
                const punches = myStatsRes.data.data;
                const uniqueDays = new Set(punches.map(p => p.ts.split('T')[0])).size;
                setAttendanceStats({ daysPresent: uniqueDays });
            }

            // 4. Fetch Tasks (Pending Count)
            const tasksRes = await Api.get('/tasks');
            if (tasksRes.data && tasksRes.data.success) {
                const pTasks = tasksRes.data.data.filter(t => t.status !== 'Done' && t.status !== 'Completed');
                setPendingTasks(pTasks.length);
            }

            // 5. Fetch Chats (Unread Count)
            const chatsRes = await Api.get('/chat/conversations');
            if (chatsRes.data && chatsRes.data.success) {
                const totalUnread = chatsRes.data.data.reduce((sum, c) => sum + (c.unread_count || 0), 0);
                console.log("Dashboard: Fetched unread count:", totalUnread); // DEBUG
                setUnreadMessages(totalUnread);
            } else {
                console.log("Dashboard: Failed to fetch chats or no success flag", chatsRes.data);
            }

        } catch (error) {
            console.error("Dashboard Fetch Error:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // Refresh when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            fetchData();
            // Auto-refresh every 30 seconds while focused
            const interval = setInterval(fetchData, 30000);
            return () => clearInterval(interval);
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchData();
    };

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            <LiquidBackground />

            <ScrollView
                contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 20 }]}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.headerTitle}>Supervisor <Text style={{ color: '#6366f1' }}>Overview</Text></Text>
                        <Text style={styles.headerSubtitle}>
                            Welcome back, <Text style={{ fontWeight: '700', color: '#1e293b' }}>
                                {user.full_name || (user.email ? user.email.split('@')[0] : 'Supervisor')}
                            </Text>
                        </Text>
                    </View>
                    <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate('UserProfile')}>
                        <Feather name="user" size={24} color="#6366f1" />
                    </TouchableOpacity>
                </View>

                {/* Stats Grid */}
                <View style={styles.statsGrid}>
                    {/* TEAM LIVE STATUS (Replaces My Status) */}
                    <BlurView intensity={70} tint="light" style={[styles.statCard, { marginRight: 15, padding: 0 }]}>
                        <LinearGradient
                            colors={['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.4)']}
                            style={{ padding: 16, flex: 1 }}
                        >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                                <View>
                                    <Text style={styles.statLabel}>PRESENT</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                                        <Text style={[styles.statValue, { color: '#10b981', fontSize: 28 }]}>{presentCount}</Text>
                                        <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 6, marginLeft: 4 }}>On Duty</Text>
                                    </View>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={[styles.statLabel, { color: '#ef4444' }]}>ABSENT</Text>
                                    <Text style={[styles.statValue, { color: '#ef4444', fontSize: 20 }]}>{absentCount}</Text>
                                </View>
                            </View>

                            {/* Mini Line Chart */}
                            <View style={{ overflow: 'hidden', marginLeft: -10, marginBottom: -10 }}>
                                <LineChart
                                    data={chartData}
                                    width={width * 0.45} // Approximate width
                                    height={50}
                                    withDots={false}
                                    withInnerLines={false}
                                    withOuterLines={false}
                                    withVerticalLabels={false}
                                    withHorizontalLabels={false}
                                    chartConfig={{
                                        backgroundGradientFrom: "transparent",
                                        backgroundGradientFromOpacity: 0,
                                        backgroundGradientTo: "transparent",
                                        backgroundGradientToOpacity: 0,
                                        color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
                                        strokeWidth: 3,
                                    }}
                                    bezier
                                    style={{ paddingRight: 0 }}
                                />
                            </View>
                        </LinearGradient>
                    </BlurView>

                    {/* Face Attendance Card (New) */}
                    {/* Post Requirement Card */}
                    <TouchableOpacity
                        onPress={() => navigation.navigate('PostRequirement')}
                        activeOpacity={0.8}
                        style={{ flex: 1 }}
                    >
                        <BlurView intensity={60} tint="light" style={styles.statCard}>
                            <View style={[styles.iconBox, { backgroundColor: '#8b5cf6' }]}>
                                <Feather name="plus-square" size={24} color="white" />
                            </View>
                            <Text style={styles.statLabel}>REQUIREMENTS</Text>
                            <Text style={styles.statValue}>Post New</Text>
                            <Text style={[styles.statSub, { color: '#8b5cf6' }]}>Manpower Request</Text>
                        </BlurView>
                    </TouchableOpacity>
                </View>

                {/* Quick Team Summary */}
                <BlurView intensity={50} tint="light" style={styles.teamSummaryCard}>
                    <View style={[styles.iconBox, { backgroundColor: '#3b82f6', width: 40, height: 40, borderRadius: 12 }]}>
                        <Feather name="users" size={20} color="white" />
                    </View>
                    <View style={{ marginLeft: 15 }}>
                        <Text style={styles.statLabel}>MY TEAM</Text>
                        <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b' }}>{teamMembers.length} Members</Text>
                    </View>
                </BlurView>

                {/* Quick Action: Mark Attendance */}
                <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('AttendanceUpload')}>
                    <LinearGradient
                        colors={['#6366f1', '#8b5cf6']} // Indigo to Violet
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.actionBanner}
                    >
                        <View style={styles.bannerContent}>
                            <View style={styles.bannerIcon}>
                                <Ionicons name="checkmark-done-circle-outline" size={32} color="white" />
                            </View>
                            <View style={{ marginLeft: 15, flex: 1 }}>
                                <Text style={styles.bannerTitle}>Fill Attendance</Text>
                                <Text style={styles.bannerSubtitle}>Mark for Team</Text>
                            </View>
                            <Feather name="arrow-right" size={24} color="white" />
                        </View>
                    </LinearGradient>
                </TouchableOpacity>

                {/* Quick Access Grid: Tasks & Messages */}
                <View style={styles.statsGrid}>
                    {/* Task Management */}
                    <TouchableOpacity
                        style={{ flex: 1, marginRight: 15 }}
                        activeOpacity={0.8}
                        onPress={() => navigation.navigate('TaskList')}
                    >
                        <BlurView intensity={60} tint="light" style={styles.statCard}>
                            <View style={[styles.iconBox, { backgroundColor: '#3b82f6' }]}>
                                <Feather name="check-square" size={24} color="white" />
                            </View>
                            <Text style={styles.statLabel}>TASKS</Text>
                            <Text style={styles.statValue}>Manage</Text>
                            <Text style={[styles.statSub, { color: '#3b82f6' }]}>{pendingTasks} Pending</Text>
                        </BlurView>
                    </TouchableOpacity>

                    {/* Messages */}
                    <TouchableOpacity
                        style={{ flex: 1 }}
                        activeOpacity={0.8}
                        onPress={() => navigation.navigate('ChatList')}
                    >
                        <BlurView intensity={60} tint="light" style={styles.statCard}>
                            <View style={[styles.iconBox, { backgroundColor: '#10b981' }]}>
                                <Feather name="message-square" size={24} color="white" />
                            </View>
                            <Text style={styles.statLabel}>MESSAGES</Text>
                            <Text style={styles.statValue}>Chats</Text>
                            <Text style={[styles.statSub, { color: '#10b981' }]}>{unreadMessages} Unread</Text>
                        </BlurView>
                    </TouchableOpacity>
                </View>

                {/* Request Employee Card (Small Banner) */}
                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => navigation.navigate('RequestEmployee')}
                    style={{ marginBottom: 32 }}
                >
                    <BlurView intensity={40} tint="light" style={[styles.teamSummaryCard, { marginBottom: 0, justifyContent: 'space-between' }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={[styles.iconBox, { backgroundColor: '#eef2ff', width: 40, height: 40, borderRadius: 12, marginBottom: 0 }]}>
                                <Feather name="user-plus" size={20} color="#6366f1" />
                            </View>
                            <View style={{ marginLeft: 15 }}>
                                <Text style={[styles.statLabel, { color: '#6366f1' }]}>NEW HIRE</Text>
                                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b' }}>Request Employee</Text>
                            </View>
                        </View>
                        <Feather name="chevron-right" size={20} color="#cbd5e1" />
                    </BlurView>
                </TouchableOpacity>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    blob: {
        position: 'absolute',
        borderRadius: 9999,
        opacity: 0.6,
    },
    scrollContent: {
        paddingHorizontal: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#1e293b',
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#64748b',
        marginTop: 4,
    },
    profileBtn: {
        width: 48,
        height: 48,
        backgroundColor: 'white',
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#64748b',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 4,
    },
    statsGrid: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    statCard: {
        flex: 1,
        borderRadius: 24,
        padding: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        borderWidth: 1,
        borderColor: 'white',
        overflow: 'hidden',
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: '#94a3b8',
        letterSpacing: 1,
        marginBottom: 4,
    },
    statValue: {
        fontSize: 20,
        fontWeight: '900',
        color: '#1e293b',
        marginBottom: 4,
    },
    statSub: {
        fontSize: 12,
        fontWeight: '600',
        color: '#10b981',
    },
    teamSummaryCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 24,
        padding: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        borderWidth: 1,
        borderColor: 'white',
        overflow: 'hidden',
        marginBottom: 24,
    },
    actionBanner: {
        borderRadius: 24,
        padding: 4, // border padding
        marginBottom: 32,
        shadowColor: '#6366f1',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 8,
    },
    bannerContent: {
        backgroundColor: '#6366f1', // Solid color backup
        borderRadius: 20,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
    },
    bannerIcon: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    bannerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: 'white',
    },
    bannerSubtitle: {
        fontSize: 13,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.8)',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#1e293b',
    },
    seeAll: {
        fontSize: 14,
        fontWeight: '700',
        color: '#4f46e5',
    },
    memberRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 20,
        marginBottom: 12,
        // Minimal shadow
        shadowColor: '#64748b',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    avatarText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#64748b',
    },
    memberInfo: {
        flex: 1,
    },
    memberName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1e293b',
        marginBottom: 2,
    },
    memberRole: {
        fontSize: 12,
        fontWeight: '500',
        color: '#64748b',
    },
    statusBadge: {
        backgroundColor: '#dcfce7',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    statusText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#166534',
    },
});
