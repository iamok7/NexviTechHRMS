import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, Image, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Api from '../../api/Api';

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

        {/* Bottom Left Blob - Orange/Peach */}
        <View style={[styles.blob, {
            backgroundColor: 'rgba(251, 146, 60, 0.2)',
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

export default function FaceAttendanceSelect({ navigation }) {
    const insets = useSafeAreaInsets();
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Hide Native Header
    React.useLayoutEffect(() => {
        navigation.setOptions({ headerShown: false });
    }, [navigation]);

    // Use Focus Effect to refresh when screen is visited
    useFocusEffect(
        React.useCallback(() => {
            fetchEmployees();
        }, [])
    );

    const onRefresh = React.useCallback(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        setLoading(true);
        try {
            // Reusing the department employees endpoint
            console.log("[DEBUG] Fetching employees for Face Attendance Select...");
            const res = await Api.get('/attendance/department-employees');
            if (res.data && res.data.success) {
                console.log(`[DEBUG] Fetched ${res.data.data.length} employees`);
                setEmployees(res.data.data);
            }
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Failed to fetch team members");
        } finally {
            setLoading(false);
        }
    };

    const filteredEmployees = employees.filter(emp => {
        const fullName = `${emp.first_name} ${emp.last_name || ''}`.toLowerCase();
        return fullName.includes(searchQuery.toLowerCase());
    });

    const handleSelectEmployee = (employee) => {
        console.log("[DEBUG] Selected Employee:", employee.id, "Company:", employee.company_id);
        navigation.navigate('FaceAttendanceCamera', { employee });
    };

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            {/* Header */}
            <BlurView intensity={80} tint="light" style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Feather name="arrow-left" size={24} color="#1e293b" />
                    </TouchableOpacity>
                    <View style={{ marginLeft: 12 }}>
                        <Text style={styles.headerTitle}>Face Attendance</Text>
                        <Text style={styles.headerSub}>Select member to verify</Text>
                    </View>
                </View>
            </BlurView>

            {/* Search */}
            <View style={styles.searchContainer}>
                <View style={styles.searchWrapper}>
                    <Feather name="search" size={20} color="#94a3b8" style={{ marginRight: 10 }} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search team member..."
                        placeholderTextColor="#94a3b8"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>
            </View>

            {/* List */}
            {loading ? (
                <View style={styles.centerBox}>
                    <Text style={{ color: '#64748b' }}>Loading...</Text>
                </View>
            ) : filteredEmployees.length === 0 ? (
                <View style={styles.centerBox}>
                    <Text style={{ color: '#64748b' }}>No members found.</Text>
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={loading} onRefresh={onRefresh} />
                    }
                >
                    {filteredEmployees.map((emp) => (
                        <TouchableOpacity
                            key={emp.id}
                            style={styles.card}
                            onPress={() => handleSelectEmployee(emp)}
                            activeOpacity={0.7}
                        >
                            <LinearGradient
                                colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.7)']}
                                style={styles.cardGradient}
                            >
                                <View style={styles.avatar}>
                                    <Text style={styles.avatarText}>
                                        {emp.first_name[0]}{emp.last_name ? emp.last_name[0] : ''}
                                    </Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.name}>{emp.first_name} {emp.last_name}</Text>
                                    <Text style={styles.role}>{emp.designation || 'Employee'}</Text>
                                </View>
                                <Feather name="camera" size={20} color="#6366f1" />
                            </LinearGradient>
                        </TouchableOpacity>
                    ))}
                    <View style={{ height: 40 }} />
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    blob: { position: 'absolute', borderRadius: 999, opacity: 0.6 },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.3)', zIndex: 10 },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
    headerSub: { fontSize: 12, color: '#64748b', fontWeight: '500' },
    searchContainer: { paddingHorizontal: 20, marginTop: 15, marginBottom: 10 },
    searchWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 16, paddingHorizontal: 16, height: 50, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
    searchInput: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1e293b' },
    centerBox: { alignItems: 'center', justifyContent: 'center', marginTop: 50 },
    listContent: { paddingHorizontal: 20, paddingTop: 10 },
    card: { marginBottom: 12, borderRadius: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
    cardGradient: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: 'white' },
    avatar: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#e0e7ff', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    avatarText: { fontSize: 16, fontWeight: '800', color: '#4338ca' },
    name: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
    role: { fontSize: 12, color: '#64748b', marginTop: 2 },
});
