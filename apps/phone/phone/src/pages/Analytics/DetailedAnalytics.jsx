import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';
import Api from '../../api/Api';

const { width } = Dimensions.get('window');

const GlassCard = ({ children, style, intensity = 40 }) => (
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

const GlassDropdown = ({ label, value, items, onSelect, placeholder = "Select..." }) => {
    const [visible, setVisible] = useState(false);

    return (
        <View style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600', marginBottom: 4, marginLeft: 4 }}>{label}</Text>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setVisible(!visible)}
                style={{
                    backgroundColor: 'white',
                    borderRadius: 12,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: '#e2e8f0',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}
            >
                <Text style={{ color: value ? '#1e293b' : '#94a3b8', fontWeight: '500' }}>
                    {value ? items.find(i => i.id === value)?.name : placeholder}
                </Text>
                <Feather name={visible ? "chevron-up" : "chevron-down"} size={20} color="#64748b" />
            </TouchableOpacity>
            {visible && (
                <View style={{
                    backgroundColor: 'white',
                    borderRadius: 12,
                    marginTop: 4,
                    borderWidth: 1,
                    borderColor: '#e2e8f0',
                    overflow: 'hidden',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    elevation: 3
                }}>
                    <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                        {items.map((item) => (
                            <TouchableOpacity
                                key={item.id}
                                onPress={() => { onSelect(item.id); setVisible(false); }}
                                style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}
                            >
                                <Text style={{ color: '#334155' }}>{item.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            )}
        </View>
    );
};

const DetailedAnalytics = ({ navigation }) => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    // Filters State
    const [companies, setCompanies] = useState([]);
    const [clients, setClients] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [selectedClient, setSelectedClient] = useState(null);

    useFocusEffect(
        useCallback(() => {
            fetchMasters();
        }, [])
    );

    useEffect(() => {
        fetchAnalytics();
    }, [selectedCompany, selectedClient]); // Refetch when filters change

    const fetchMasters = async () => {
        try {
            const coRes = await Api.get('/master/companies');
            if (coRes.data.success) {
                setCompanies(coRes.data.data);
            }
        } catch (error) {
            console.error("Fetch Masters Error:", error);
        }
    };

    const handleCompanySelect = async (companyId) => {
        setSelectedCompany(companyId);
        setSelectedClient(null); // Reset client
        // Fetch clients for this company
        if (companyId) {
            try {
                const clRes = await Api.get(`/clients?company_id=${companyId}`);
                if (clRes.data.success) {
                    setClients(clRes.data.data);
                }
            } catch (e) { console.error(e); }
        } else {
            setClients([]);
        }
    };

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            let query = '/analytics/dashboard?';
            if (selectedCompany) query += `company_id=${selectedCompany}&`;
            if (selectedClient) query += `client_id=${selectedClient}`;

            const res = await Api.get(query);
            if (res.data.success) {
                setData(res.data.data);
            }
        } catch (error) {
            console.error("Analytics Fetch Error:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading && !data) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4f46e5" />
                <Text style={styles.loadingText}>Analyzing Data...</Text>
            </View>
        );
    }

    if (!data) return null;

    const { financials, leaderboard, trend, workforce } = data;

    // Formatting currency
    const formattedPayout = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(financials.total_payout);

    // Prepare Workforce Data for UI
    // Ensure we have labels and data, limit to top 8 for readability if too many
    const workforceLabels = workforce.map(w => w.name.length > 10 ? w.name.substring(0, 10) + '..' : w.name);
    const workforceValues = workforce.map(w => w.count);

    // Dynamic Widths for Horizontal Scroll
    const trendWidth = Math.max(width - 56, trend.labels.length * 60);
    const workforceWidth = Math.max(width - 56, workforceLabels.length * 60);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <View style={styles.bgContainer}>
                <LinearGradient colors={['#f8fafc', '#e2e8f0']} style={StyleSheet.absoluteFill} />
            </View>

            {/* Background Blobs */}
            <View style={[styles.blob, { backgroundColor: '#d1fae5', top: -100, right: -50, width: 300, height: 300 }]} />
            <View style={[styles.blob, { backgroundColor: '#e0e7ff', bottom: 100, left: -50, width: 250, height: 250 }]} />

            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1e293b" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Analytics Console</Text>
                    <TouchableOpacity onPress={fetchAnalytics} style={styles.refreshButton}>
                        <Ionicons name="reload" size={20} color="#64748b" />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                    {/* Filters Section */}
                    <View style={{ marginBottom: 10 }}>
                        <GlassDropdown
                            label="Filter by Company"
                            value={selectedCompany}
                            items={[{ id: null, name: 'All Companies' }, ...companies]}
                            onSelect={handleCompanySelect}
                            placeholder="All Companies"
                        />
                        {selectedCompany && (
                            <GlassDropdown
                                label="Filter by Client"
                                value={selectedClient}
                                items={[{ id: null, name: 'All Clients' }, ...clients]}
                                onSelect={setSelectedClient}
                                placeholder="All Clients"
                            />
                        )}
                    </View>

                    {/* Financial Overview */}
                    <GlassCard style={styles.financeCard}>
                        <View style={styles.financeHeader}>
                            <View>
                                <Text style={styles.label}>Total Monthly Payouts</Text>
                                <Text style={styles.bigMoney}>{formattedPayout}</Text>
                            </View>
                            <View style={styles.financeIcon}>
                                <MaterialCommunityIcons name="finance" size={28} color="#10b981" />
                            </View>
                        </View>
                        <Text style={styles.subText}>Net salary based on current filters</Text>
                    </GlassCard>

                    {/* Attendance Output Leaderboard */}
                    <Text style={styles.sectionHeader}>
                        {selectedClient ? "Top Departments" : (selectedCompany ? "Top Clients" : "Top performing Sites")}
                    </Text>
                    <GlassCard style={styles.leaderboardCard}>
                        <View style={styles.tableHeader}>
                            <Text style={[styles.th, { flex: 2 }]}>Name</Text>
                            <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>Attendance</Text>
                        </View>
                        {leaderboard.map((item, index) => (
                            <View key={index} style={[styles.tableRow, index !== leaderboard.length - 1 && styles.borderBottom]}>
                                <View style={{ flex: 2 }}>
                                    <Text style={styles.tdTitle}>{item.name}</Text>
                                    <Text style={styles.tdSub}>{item.client}</Text>
                                </View>
                                <Text style={[styles.tdValue, { flex: 1 }]}>{item.value} days</Text>
                            </View>
                        ))}
                        {leaderboard.length === 0 && <Text style={styles.emptyText}>No data available for this selection.</Text>}
                    </GlassCard>

                    {/* Attendance Trend */}
                    <Text style={styles.sectionHeader}>7-Day Attendance Trend</Text>
                    <GlassCard style={styles.chartCard}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <LineChart
                                data={{
                                    labels: trend.labels,
                                    datasets: [{ data: trend.data }]
                                }}
                                width={trendWidth}
                                height={220}
                                yAxisInterval={1}
                                chartConfig={{
                                    backgroundColor: "transparent",
                                    backgroundGradientFrom: "#fff",
                                    backgroundGradientFromOpacity: 0,
                                    backgroundGradientTo: "#fff",
                                    backgroundGradientToOpacity: 0,
                                    decimalPlaces: 0,
                                    color: (opacity = 1) => `rgba(79, 70, 229, ${opacity})`,
                                    labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                                    style: { borderRadius: 16 },
                                    propsForDots: { r: "5", strokeWidth: "2", stroke: "#4f46e5" }
                                }}
                                bezier
                                style={{ marginVertical: 8, borderRadius: 16 }}
                                onDataPointClick={({ value, dataset, getColor }) => {
                                    alert(`Attendance: ${value}`);
                                }}
                            />
                        </ScrollView>
                        <Text style={styles.hintText}>Scroll horizontally to see more data • Tap points for details</Text>
                    </GlassCard>

                    {/* Workforce Distribution */}
                    <Text style={styles.sectionHeader}>Workforce Distribution</Text>
                    <GlassCard style={styles.chartCard}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {workforceValues.length > 0 ? (
                                <BarChart
                                    data={{
                                        labels: workforceLabels,
                                        datasets: [{ data: workforceValues }]
                                    }}
                                    width={workforceWidth}
                                    height={220}
                                    yAxisLabel=""
                                    chartConfig={{
                                        backgroundColor: "transparent",
                                        backgroundGradientFrom: "#fff",
                                        backgroundGradientFromOpacity: 0,
                                        backgroundGradientTo: "#fff",
                                        backgroundGradientToOpacity: 0,
                                        color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
                                        labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                                        barPercentage: 0.7,
                                    }}
                                    style={{ marginVertical: 8, borderRadius: 16 }}
                                    showValuesOnTopOfBars
                                />
                            ) : (
                                <Text style={styles.emptyText}>No workforce data available.</Text>
                            )}
                        </ScrollView>
                    </GlassCard>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    bgContainer: { ...StyleSheet.absoluteFillObject },
    blob: { position: 'absolute', borderRadius: 999, opacity: 0.6 },

    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 12, color: '#64748b' },

    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
    backButton: { padding: 8, backgroundColor: 'white', borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    headerTitle: { fontSize: 20, fontWeight: '800', color: '#1e293b' },
    refreshButton: { padding: 8, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 12 },

    scrollContent: { paddingHorizontal: 20 },

    cardContainer: { borderRadius: 24, overflow: 'hidden', marginBottom: 20, backgroundColor: '#fff', shadowColor: '#64748b', shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 },
    blurContainer: {},
    cardGradient: { padding: 20 },

    financeCard: { borderColor: '#10b981', borderWidth: 1 },
    financeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    label: { fontSize: 13, color: '#64748b', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
    bigMoney: { fontSize: 32, fontWeight: '900', color: '#1e293b', marginTop: 4 },
    financeIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#d1fae5', justifyContent: 'center', alignItems: 'center' },
    subText: { fontSize: 13, color: '#64748b' },

    sectionHeader: { fontSize: 18, fontWeight: '800', color: '#334155', marginBottom: 12, marginLeft: 4 },

    leaderboardCard: {},
    tableHeader: { flexDirection: 'row', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 8 },
    th: { fontSize: 12, color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' },
    tableRow: { flexDirection: 'row', paddingVertical: 12, alignItems: 'center' },
    borderBottom: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    tdTitle: { fontSize: 15, fontWeight: '600', color: '#1e293b' },
    tdSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
    tdValue: { fontSize: 16, fontWeight: '700', color: '#10b981', textAlign: 'right' },

    chartCard: { padding: 0 },
    emptyText: { textAlign: 'center', color: '#94a3b8', padding: 20 },
    hintText: { textAlign: 'center', color: '#94a3b8', fontSize: 11, marginBottom: 12, marginTop: -4 }
});

export default DetailedAnalytics;
