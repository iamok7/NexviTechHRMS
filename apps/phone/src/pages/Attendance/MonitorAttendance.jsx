import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Api from '../../api/Api';

const { width } = Dimensions.get('window');

const GlassCard = ({ children, style, intensity = 60 }) => (
    <View style={[styles.cardContainer, style]}>
        <BlurView intensity={intensity} tint="light" style={styles.blurContainer}>
            <LinearGradient
                colors={['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.4)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardGradient}
            >
                {children}
            </LinearGradient>
        </BlurView>
    </View>
);

const MonitorAttendance = ({ navigation }) => {
    const [loading, setLoading] = useState(true);
    const [employees, setEmployees] = useState([]);
    const [expandedCompany, setExpandedCompany] = useState(null);

    useFocusEffect(
        useCallback(() => {
            fetchData();
        }, [])
    );

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await Api.get('/attendance/department-employees');
            if (res.data.success) {
                setEmployees(res.data.data);
            }
        } catch (error) {
            console.error("Fetch Error:", error);
        } finally {
            setLoading(false);
        }
    };

    // Aggregation Logic
    const stats = useMemo(() => {
        const total = employees.length;
        const present = employees.filter(e => e.status === 'Present').length;
        const absent = employees.filter(e => e.status === 'Absent').length;

        // Group by Company -> Client
        const byCompany = {};

        employees.forEach(e => {
            const compName = e.company_name || 'Unknown Company';
            const clientName = e.client_name || 'Office';

            if (!byCompany[compName]) {
                byCompany[compName] = {
                    total: 0,
                    present: 0,
                    clients: {}
                };
            }

            byCompany[compName].total++;
            if (e.status === 'Present') byCompany[compName].present++;

            if (!byCompany[compName].clients[clientName]) {
                byCompany[compName].clients[clientName] = { total: 0, present: 0 };
            }
            byCompany[compName].clients[clientName].total++;
            if (e.status === 'Present') byCompany[compName].clients[clientName].present++;
        });

        return { total, present, absent, byCompany };
    }, [employees]);

    const globalPercentage = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;

    const toggleCompany = (compName) => {
        setExpandedCompany(expandedCompany === compName ? null : compName);
    };

    const getProgressColor = (percent) => {
        if (percent >= 90) return ['#10b981', '#059669']; // Emerald
        if (percent >= 75) return ['#f59e0b', '#d97706']; // Amber
        return ['#ef4444', '#dc2626']; // Red
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* Soft Light Background */}
            <View style={styles.bgContainer}>
                <LinearGradient
                    colors={['#f8fafc', '#e2e8f0']}
                    style={StyleSheet.absoluteFill}
                />
            </View>

            {/* Background Blobs for specific touch of color */}
            <View style={[styles.blob, { backgroundColor: '#dbeafe', top: -50, right: -100, width: 400, height: 400, opacity: 0.8 }]} />
            <View style={[styles.blob, { backgroundColor: '#fce7f3', bottom: 50, left: -50, width: 300, height: 300, opacity: 0.8 }]} />

            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1e293b" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Live Attendance</Text>
                    <TouchableOpacity onPress={fetchData} style={styles.refreshButton}>
                        <Ionicons name="reload" size={20} color="#475569" />
                    </TouchableOpacity>
                </View>

                {loading ? (
                    <View style={styles.center}>
                        <ActivityIndicator size="large" color="#4f46e5" />
                        <Text style={styles.loadingText}>Syncing Data...</Text>
                    </View>
                ) : (
                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                        {/* Hero Stat Card */}
                        <GlassCard style={styles.heroCard}>
                            <View style={styles.heroInner}>
                                <View>
                                    <Text style={styles.heroLabel}>Total Turnout</Text>
                                    <Text style={styles.heroPercentage}>{globalPercentage}%</Text>
                                    <Text style={styles.heroSub}>{stats.present} working today</Text>
                                </View>
                                <View style={styles.ringContainer}>
                                    {/* Ring Chart */}
                                    <View style={[styles.ring, { borderColor: '#e2e8f0' }]} />
                                    <View style={[styles.ring, { borderColor: '#10b981', borderTopColor: 'transparent', borderLeftColor: 'transparent', transform: [{ rotate: '45deg' }] }]} />
                                    <View style={styles.ringIcon}>
                                        <MaterialCommunityIcons name="clock-check-outline" size={32} color="#4f46e5" />
                                    </View>
                                </View>
                            </View>

                            <View style={styles.statsGrid}>
                                <View style={styles.statBox}>
                                    <Text style={[styles.statNum, { color: '#6366f1' }]}>{stats.total}</Text>
                                    <Text style={styles.statLbl}>Total</Text>
                                </View>
                                <View style={styles.statDivider} />
                                <View style={styles.statBox}>
                                    <Text style={[styles.statNum, { color: '#10b981' }]}>{stats.present}</Text>
                                    <Text style={styles.statLbl}>Present</Text>
                                </View>
                                <View style={styles.statDivider} />
                                <View style={styles.statBox}>
                                    <Text style={[styles.statNum, { color: '#f43f5e' }]}>{stats.absent}</Text>
                                    <Text style={styles.statLbl}>Absent</Text>
                                </View>
                            </View>
                        </GlassCard>

                        <Text style={styles.sectionHeader}>Site Breakdown</Text>

                        {Object.keys(stats.byCompany).map((compName) => {
                            const compData = stats.byCompany[compName];
                            const compPercent = stats.total > 0 ? Math.round((compData.present / compData.total) * 100) : 0;
                            const isExpanded = expandedCompany === compName;

                            // Calculate Absent % for Stacked Bar
                            const absentPercent = 100 - compPercent;

                            return (
                                <View key={compName} style={styles.groupWrapper}>
                                    <TouchableOpacity
                                        activeOpacity={0.9}
                                        onPress={() => toggleCompany(compName)}
                                    >
                                        <GlassCard style={{ marginBottom: 0 }}>
                                            <View style={styles.row}>
                                                <View style={styles.iconBox}>
                                                    <LinearGradient colors={['#4f46e5', '#818cf8']} style={styles.iconGradient}>
                                                        <Feather name="briefcase" size={18} color="#fff" />
                                                    </LinearGradient>
                                                </View>
                                                <View style={{ flex: 1, paddingHorizontal: 12 }}>
                                                    <Text style={styles.rowTitle} numberOfLines={1}>{compName}</Text>
                                                    <View style={styles.progressBarBg}>
                                                        {/* Stacked Bar for Company */}
                                                        <View style={{ flexDirection: 'row', width: '100%', height: '100%' }}>
                                                            <LinearGradient
                                                                colors={['#10b981', '#34d399']}
                                                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                                                style={{ flex: compPercent, height: '100%' }}
                                                            />
                                                            <LinearGradient
                                                                colors={['#ef4444', '#f87171']}
                                                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                                                style={{ flex: absentPercent, height: '100%' }}
                                                            />
                                                        </View>
                                                    </View>
                                                </View>
                                                <View style={{ alignItems: 'flex-end' }}>
                                                    <Text style={styles.percentText}>{compPercent}%</Text>
                                                    <Text style={styles.countText}>{compData.present}/{compData.total}</Text>
                                                </View>
                                                <Ionicons
                                                    name={isExpanded ? "chevron-up" : "chevron-down"}
                                                    size={18} color="#94a3b8" style={{ marginLeft: 8 }}
                                                />
                                            </View>
                                        </GlassCard>
                                    </TouchableOpacity>

                                    {isExpanded && (
                                        <View style={styles.childrenContainer}>
                                            {Object.keys(compData.clients).map(clientName => {
                                                const clientData = compData.clients[clientName];
                                                const clientPresentPct = clientData.total > 0 ? Math.round((clientData.present / clientData.total) * 100) : 0;
                                                const clientAbsentPct = 100 - clientPresentPct;

                                                return (
                                                    <View key={clientName} style={styles.clientCard}>
                                                        <View style={styles.flexRow}>
                                                            <Text style={styles.childTitle}>{clientName}</Text>
                                                            <View style={styles.badge}>
                                                                <Text style={styles.badgeText}>{clientPresentPct}% Present</Text>
                                                            </View>
                                                        </View>

                                                        <View style={styles.stackedBarContainer}>
                                                            <View style={[styles.stackedBarSegment, { flex: clientPresentPct, backgroundColor: '#10b981', borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }]} />
                                                            <View style={[styles.stackedBarSegment, { flex: clientAbsentPct, backgroundColor: '#ef4444', borderTopRightRadius: 4, borderBottomRightRadius: 4 }]} />
                                                        </View>

                                                        <View style={styles.flexRow}>
                                                            <View style={styles.statPill}>
                                                                <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
                                                                <Text style={styles.pillText}>{clientData.present} Present</Text>
                                                            </View>
                                                            <View style={styles.statPill}>
                                                                <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
                                                                <Text style={styles.pillText}>{clientData.total - clientData.present} Absent</Text>
                                                            </View>
                                                        </View>
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    )}
                                </View>
                            );
                        })}

                        {Object.keys(stats.byCompany).length === 0 && (
                            <View style={styles.emptyContainer}>
                                <Feather name="cloud-off" size={48} color="#cbd5e1" />
                                <Text style={styles.emptyText}>No attendance data available.</Text>
                            </View>
                        )}

                        <View style={{ height: 100 }} />
                    </ScrollView>
                )}
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    bgContainer: { ...StyleSheet.absoluteFillObject },
    blob: { position: 'absolute', borderRadius: 999 },

    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
    backButton: { padding: 8, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
    headerTitle: { fontSize: 20, fontWeight: '700', color: '#1e293b', letterSpacing: 0.5 },
    refreshButton: { padding: 10, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 12 },

    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { color: '#64748b', marginTop: 12, fontWeight: '500' },
    scrollContent: { paddingHorizontal: 20 },

    cardContainer: { borderRadius: 24, overflow: 'hidden', marginBottom: 16, backgroundColor: '#fff', shadowColor: '#64748b', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
    blurContainer: {},
    cardGradient: { padding: 20 },

    heroCard: {},
    heroInner: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
    heroLabel: { fontSize: 13, color: '#64748b', textTransform: 'uppercase', fontWeight: '700', letterSpacing: 1 },
    heroPercentage: { fontSize: 48, fontWeight: '800', color: '#1e293b', marginVertical: 4 },
    heroSub: { fontSize: 14, color: '#475569', fontWeight: '500' },

    ringContainer: { width: 80, height: 80, justifyContent: 'center', alignItems: 'center' },
    ring: { width: 80, height: 80, borderRadius: 40, borderWidth: 6, position: 'absolute' },
    ringIcon: { position: 'absolute' },

    statsGrid: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 16, padding: 16 },
    statBox: { alignItems: 'center', flex: 1 },
    statNum: { fontSize: 20, fontWeight: '800', marginBottom: 2 },
    statLbl: { fontSize: 12, color: '#64748b', fontWeight: '600' },
    statDivider: { width: 1, height: 24, backgroundColor: '#cbd5e1' },

    sectionHeader: { fontSize: 16, fontWeight: '700', color: '#334155', marginTop: 12, marginBottom: 16, marginLeft: 4 },

    groupWrapper: { marginBottom: 16 },
    row: { flexDirection: 'row', alignItems: 'center' },
    iconBox: { width: 40, height: 40, borderRadius: 12, overflow: 'hidden' },
    iconGradient: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    rowTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 6 },
    progressBarBg: { height: 4, backgroundColor: '#e2e8f0', borderRadius: 2, overflow: 'hidden' },
    progressBarFill: { height: '100%' },
    percentText: { fontSize: 16, fontWeight: '800', color: '#334155' },
    countText: { fontSize: 12, color: '#64748b', marginTop: 2 },

    childrenContainer: { marginTop: 8 },
    clientCard: { backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#94a3b8', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
    flexRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    childTitle: { fontSize: 15, fontWeight: '600', color: '#334155' },
    badge: { backgroundColor: '#ecfdf5', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
    badgeText: { fontSize: 12, color: '#10b981', fontWeight: '700' },
    stackedBarContainer: { flexDirection: 'row', height: 8, width: '100%', backgroundColor: '#f1f5f9', borderRadius: 4, overflow: 'hidden', marginBottom: 12 },
    stackedBarSegment: { height: '100%' },
    statPill: { flexDirection: 'row', alignItems: 'center' },
    pillText: { fontSize: 12, color: '#64748b', marginLeft: 6 },

    emptyContainer: { alignItems: 'center', marginTop: 40 },
    emptyText: { color: '#94a3b8', marginTop: 12, fontWeight: '500' }
});

export default MonitorAttendance;
