import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, RefreshControl, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Feather, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import Api from '../../api/Api';
import { LineChart, BarChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        <LinearGradient
            colors={['#FDFBF7', '#F3F4F6']} // Warmer/Neutral tone for Manager
            style={StyleSheet.absoluteFill}
        />
        {/* Top Right Blob - Emerald */}
        <View style={[styles.blob, {
            backgroundColor: 'rgba(52, 211, 153, 0.2)',
            top: -100,
            right: -100,
            width: 400,
            height: 400
        }]} />

        {/* Bottom Left Blob - Blue */}
        <View style={[styles.blob, {
            backgroundColor: 'rgba(96, 165, 250, 0.2)',
            bottom: -50,
            left: -100,
            width: 350,
            height: 350
        }]} />
    </View>
);

export default function ManagerDashboard({ navigation }) {
    const insets = useSafeAreaInsets();
    const dispatch = useDispatch();
    const { userInfo } = useSelector(state => state.user) || {};
    const user = userInfo || {};
    const [teamMembers, setTeamMembers] = useState([]);
    const [pendingTasks, setPendingTasks] = useState(0);
    const [unreadMessages, setUnreadMessages] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Calculate Team Stats
    const presentCount = teamMembers.filter(m => m.status === 'Present').length;
    const absentCount = teamMembers.filter(m => m.status === 'Absent').length;

    const [chartData, setChartData] = useState(null);
    const [chartStats, setChartStats] = useState({ average: 0, today: 0, todayCount: 0 });

    const fetchData = async () => {
        setLoading(true);
        try {
            let companyId = user.company_id;
            const meRes = await Api.get('/auth/me');
            if (meRes.data && meRes.data.success) {
                dispatch({ type: 'SET_USER', payload: { ...user, ...meRes.data.data } });
                companyId = meRes.data.data.company_id;
            }

            const teamRes = await Api.get('/attendance/department-employees');
            if (teamRes.data && teamRes.data.success) {
                setTeamMembers(teamRes.data.data);
            }

            const tasksRes = await Api.get('/tasks');
            if (tasksRes.data && tasksRes.data.success) {
                const pTasks = tasksRes.data.data.filter(t => t.status !== 'Done' && t.status !== 'Completed');
                setPendingTasks(pTasks.length);
            }

            const chatsRes = await Api.get('/chat/conversations');
            if (chatsRes.data && chatsRes.data.success) {
                const totalUnread = chatsRes.data.data.reduce((sum, c) => sum + (c.unread_count || 0), 0);
                setUnreadMessages(totalUnread);
            }

            // Fetch Real Analytics
            const analyticsRes = await Api.get(`/analytics/dashboard?company_id=${companyId || ''}`);
            if (analyticsRes.data.success) {
                const { trend, workforce } = analyticsRes.data.data;

                // Use last 5 days for small widget chart
                const labels = trend.labels.slice(-5);
                const data = trend.data.slice(-5);

                setChartData({
                    labels: labels,
                    datasets: [{ data: data }]
                });

                // Calculate Stats
                const totalEmployees = workforce.reduce((sum, item) => sum + item.count, 0);
                const todayCount = data[data.length - 1] || 0;
                const todayPct = totalEmployees ? Math.round((todayCount / totalEmployees) * 100) : 0;

                const avgCount = trend.data.reduce((a, b) => a + b, 0) / (trend.data.length || 1);
                const avgPct = totalEmployees ? Math.round((avgCount / totalEmployees) * 100) : 0;

                setChartStats({
                    average: avgPct,
                    today: todayPct,
                    todayCount: todayCount
                });
            }

        } catch (error) {
            console.error("Manager Dashboard Fetch Error:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            fetchData();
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
                        <Text style={styles.headerTitle}>Manager <Text style={{ color: '#10b981' }}>Console</Text></Text>
                        <Text style={styles.headerSubtitle}>
                            Overview for <Text style={{ fontWeight: '700', color: '#1e293b' }}>
                                {user.full_name || 'Manager'}
                            </Text>
                        </Text>
                    </View>
                    <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate('UserProfile')}>
                        <Feather name="briefcase" size={24} color="#10b981" />
                    </TouchableOpacity>
                </View>

                {/* Analytical Dashboard Widget */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Analytical Dashboard</Text>
                    <Feather name="bar-chart-2" size={20} color="#64748b" />
                </View>

                <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('DetailedAnalytics')}>
                    <BlurView intensity={60} tint="light" style={styles.analyticsCard}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingHorizontal: 8 }}>
                            <Text style={styles.chartTitle}>Team Attendance Trend</Text>
                            <Feather name="chevron-right" size={20} color="#94a3b8" />
                        </View>
                        {chartData ? (
                            <LineChart
                                data={chartData}
                                width={width - 56}
                                height={180}
                                yAxisSuffix=""
                                chartConfig={{
                                    backgroundColor: "#ffffff",
                                    backgroundGradientFrom: "#ffffff",
                                    backgroundGradientTo: "#ffffff",
                                    decimalPlaces: 0,
                                    color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`, // Emerald
                                    labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                                    style: { borderRadius: 16 },
                                    propsForDots: { r: "5", strokeWidth: "2", stroke: "#10b981" }
                                }}
                                bezier
                                style={{ marginVertical: 8, borderRadius: 16 }}
                                withInnerLines={false}
                                withOuterLines={false}
                            />
                        ) : (
                            <View style={{ height: 180, justifyContent: 'center', alignItems: 'center' }}>
                                <Text style={{ color: '#94a3b8' }}>Loading Analytics...</Text>
                            </View>
                        )}
                        <View style={styles.analyticsStats}>
                            <View style={styles.anaStat}>
                                <Text style={styles.anaLabel}>Average</Text>
                                <Text style={styles.anaValue}>{chartStats.average}%</Text>
                            </View>
                            <View style={styles.anaStat}>
                                <Text style={styles.anaLabel}>Today</Text>
                                <Text style={[styles.anaValue, { color: chartStats.today > 80 ? '#10b981' : '#f59e0b' }]}>
                                    {chartStats.today}%
                                </Text>
                            </View>
                            <View style={styles.anaStat}>
                                <Text style={styles.anaLabel}>Performance</Text>
                                <Text style={styles.anaValue}>{chartStats.average > 85 ? 'Excellent' : chartStats.average > 75 ? 'Good' : 'Avg'}</Text>
                            </View>
                        </View>
                    </BlurView>
                </TouchableOpacity>

                {/* Main Widgets: Task Manager & Chat */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Quick Actions</Text>
                </View>

                <View style={styles.widgetGrid}>
                    {/* Task Manager Widget */}
                    <TouchableOpacity
                        style={styles.widgetCard}
                        activeOpacity={0.9}
                        onPress={() => navigation.navigate('TaskList')}
                    >
                        <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.widgetGradient}>
                            <Feather name="check-square" size={24} color="white" style={{ marginBottom: 8 }} />
                            <Text style={styles.widgetTitle}>Task Manager</Text>
                            <Text style={styles.widgetSub}>{pendingTasks} Active Tasks</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    {/* Chat Widget */}
                    <TouchableOpacity
                        style={styles.widgetCard}
                        activeOpacity={0.9}
                        onPress={() => navigation.navigate('ChatList')}
                    >
                        <LinearGradient colors={['#8b5cf6', '#7c3aed']} style={styles.widgetGradient}>
                            <Feather name="message-square" size={24} color="white" style={{ marginBottom: 8 }} />
                            <Text style={styles.widgetTitle}>Team Chat</Text>
                            <Text style={styles.widgetSub}>{unreadMessages} Unread</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                {/* Team Management Widget (Admin/HR Only) */}
                {(user.roles && (user.roles.includes('admin') || user.roles.includes('hr'))) && (
                    <TouchableOpacity
                        style={[styles.widgetCard, { height: 100, marginBottom: 24 }]}
                        activeOpacity={0.9}
                        onPress={() => navigation.navigate('UserManagement')}
                    >
                        <LinearGradient colors={['#10b981', '#059669']} style={[styles.widgetGradient, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                            <View>
                                <Text style={styles.widgetTitle}>Team Management</Text>
                                <Text style={styles.widgetSub}>Manage User Credentials</Text>
                            </View>
                            <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: 12, borderRadius: 12 }}>
                                <Feather name="users" size={24} color="white" />
                            </View>
                        </LinearGradient>
                    </TouchableOpacity>
                )}

                {/* Monitor Attendance Widget */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Monitor Attendance</Text>
                </View>

                <BlurView intensity={50} tint="light" style={styles.monitorCard}>
                    <View style={styles.monitorHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={styles.monitorIcon}>
                                <Feather name="users" size={20} color="#10b981" />
                            </View>
                            <Text style={styles.monitorTitle}>Live Status</Text>
                        </View>
                        <Text style={styles.monitorCount}>{teamMembers.length} Employees</Text>
                    </View>

                    <View style={styles.monitorStats}>
                        <View style={styles.mStat}>
                            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
                            <Text style={styles.mLabel}>Present: {presentCount}</Text>
                        </View>
                        <View style={styles.mStat}>
                            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
                            <Text style={styles.mLabel}>Absent: {absentCount}</Text>
                        </View>
                        <View style={styles.mStat}>
                            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
                            <Text style={styles.mLabel}>Late: 0</Text>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={styles.monitorBtn}
                        onPress={() => {
                            navigation.navigate('MonitorAttendance')
                        }}
                    >
                        <Text style={styles.monitorBtnText}>View Details</Text>
                        <Feather name="bar-chart-2" size={16} color="#4f46e5" />
                    </TouchableOpacity>
                </BlurView>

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
        opacity: 0.5,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    headerTitle: {
        fontSize: 26,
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
        elevation: 4,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        marginTop: 12,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#334155',
    },
    analyticsCard: {
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 16,
        marginBottom: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    chartTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#64748b',
        marginBottom: 8,
        marginLeft: 8,
    },
    analyticsStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 12,
        paddingHorizontal: 8,
    },
    anaStat: {
        alignItems: 'center',
        flex: 1,
    },
    anaLabel: {
        fontSize: 12,
        color: '#94a3b8',
        fontWeight: '600',
        marginBottom: 2,
    },
    anaValue: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1e293b',
    },
    widgetGrid: {
        flexDirection: 'row',
        marginBottom: 16,
        gap: 16,
    },
    widgetCard: {
        flex: 1,
        height: 120,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#64748b',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        elevation: 6,
    },
    widgetGradient: {
        flex: 1,
        padding: 16,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    widgetTitle: {
        color: 'white',
        fontSize: 16,
        fontWeight: '700',
        marginTop: 4,
    },
    widgetSub: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
        fontWeight: '500',
        marginTop: 2,
    },
    monitorCard: {
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 20,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#f1f5f9',
        overflow: 'hidden',
    },
    monitorHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    monitorIcon: {
        width: 36,
        height: 36,
        backgroundColor: '#d1fae5',
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    monitorTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1e293b',
    },
    monitorCount: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748b',
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    monitorStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    mStat: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    mLabel: {
        fontSize: 13,
        color: '#475569',
        fontWeight: '600',
    },
    monitorBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        backgroundColor: '#eef2ff',
        borderRadius: 14,
    },
    monitorBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#4f46e5',
        marginRight: 8,
    },
});
