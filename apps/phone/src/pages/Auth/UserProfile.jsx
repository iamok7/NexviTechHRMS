import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Api from '../../api/Api';
import { useDispatch } from 'react-redux';

// import { setToken, setUser } from '../../store/authSlice'; // REMOVED: No slice file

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
        {/* Bottom Left Blob - Sky Blue */}
        <View style={[styles.blob, {
            backgroundColor: 'rgba(56, 189, 248, 0.2)',
            bottom: -50,
            left: -100,
            width: 350,
            height: 350
        }]} />
        {/* Middle Blob */}
        <View style={[styles.blob, {
            backgroundColor: 'rgba(192, 132, 252, 0.15)',
            top: '30%',
            left: '10%',
            width: 200,
            height: 200
        }]} />
    </View>
);

export default function UserProfile({ navigation }) {
    const insets = useSafeAreaInsets();
    const dispatch = useDispatch();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        setLoading(true);
        try {
            // 1. Get User ID & Linked Employee ID
            const meRes = await Api.get('/auth/me');
            if (meRes.data && meRes.data.success) {
                const userData = meRes.data.data;

                if (userData.employeeId) {
                    // 2. Fetch Full Employee Profile
                    const empRes = await Api.get(`/employees/${userData.employeeId}`);
                    if (empRes.data && empRes.data.success) {
                        setProfile(empRes.data.data);
                    } else {
                        // Fallback to user data if employee fetch fails
                        setProfile({
                            first_name: userData.full_name?.split(' ')[0] || 'User',
                            last_name: userData.full_name?.split(' ').slice(1).join(' ') || '',
                            email: userData.email,
                            role: userData.roles?.[0] || 'User'
                        });
                    }
                } else {
                    // No linked employee, just show user data
                    setProfile({
                        first_name: userData.full_name?.split(' ')[0] || 'User',
                        last_name: userData.full_name?.split(' ').slice(1).join(' ') || '',
                        email: userData.email,
                        role: userData.roles?.[0] || 'User'
                    });
                }
            }
        } catch (error) {
            console.error("Profile Fetch Error:", error);
            Alert.alert("Error", "Could not load profile.");
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        Alert.alert("Logout", "Are you sure looking to logout?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Logout",
                style: 'destructive',
                onPress: () => {
                    dispatch({ type: 'LOGOUT' });
                    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                }
            }
        ]);
    };

    const InfoRow = ({ icon, label, value }) => (
        <View style={styles.infoRow}>
            <View style={styles.infoIconBox}>
                <Feather name={icon} size={18} color="#6366f1" />
            </View>
            <View style={{ flex: 1, marginLeft: 15 }}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value || '-'}</Text>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Feather name="arrow-left" size={24} color="#1e293b" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Profile</Text>
                <View style={{ width: 40 }} />
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#6366f1" />
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                    {/* Profile Card */}
                    <BlurView intensity={80} tint="light" style={styles.card}>
                        <LinearGradient
                            colors={['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.5)']}
                            style={styles.cardGradient}
                        >
                            <View style={styles.avatarContainer}>
                                <LinearGradient
                                    colors={['#6366f1', '#8b5cf6']}
                                    style={styles.avatar}
                                >
                                    <Text style={styles.avatarText}>
                                        {profile?.first_name?.[0]}{profile?.last_name?.[0]}
                                    </Text>
                                </LinearGradient>
                                <View style={styles.onlineBadge} />
                            </View>

                            <Text style={styles.name}>{profile?.first_name} {profile?.last_name}</Text>
                            <Text style={styles.role}>{profile?.designation_name || profile?.role || 'Employee'}</Text>

                            <View style={styles.divider} />

                            <InfoRow icon="mail" label="Email" value={profile?.email} />
                            <InfoRow icon="phone" label="Phone" value={profile?.phone} />
                            <InfoRow icon="map-pin" label="Location" value={profile?.location_name} />
                            <InfoRow icon="briefcase" label="Department" value={profile?.department_name} />
                        </LinearGradient>
                    </BlurView>

                    {/* Quick Actions */}
                    <Text style={styles.sectionTitle}>Quick Actions</Text>

                    {/* Self Face Attendance */}
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => navigation.navigate('FaceAttendanceCamera', { employee: profile })}
                        disabled={!profile?.id} // Disable if no linked employee ID
                    >
                        <BlurView intensity={60} tint="light" style={styles.actionCard}>
                            <View style={[styles.actionIcon, { backgroundColor: '#8b5cf6' }]}>
                                <Feather name="camera" size={24} color="white" />
                            </View>
                            <View style={{ flex: 1, marginLeft: 15 }}>
                                <Text style={styles.actionTitle}>Mark My Attendance</Text>
                                <Text style={styles.actionSub}>Use Face Recognition</Text>
                            </View>
                            <Feather name="chevron-right" size={20} color="#94a3b8" />
                        </BlurView>
                    </TouchableOpacity>

                    {/* Logout */}
                    <TouchableOpacity activeOpacity={0.8} onPress={handleLogout} style={{ marginTop: 20 }}>
                        <BlurView intensity={60} tint="light" style={[styles.actionCard, { borderColor: 'rgba(239, 68, 68, 0.2)' }]}>
                            <View style={[styles.actionIcon, { backgroundColor: '#ef4444' }]}>
                                <Feather name="log-out" size={24} color="white" />
                            </View>
                            <View style={{ flex: 1, marginLeft: 15 }}>
                                <Text style={[styles.actionTitle, { color: '#ef4444' }]}>Logout</Text>
                            </View>
                        </BlurView>
                    </TouchableOpacity>

                    <Text style={styles.version}>App Version 1.0.5 (Build 2026)</Text>
                    <View style={{ height: 40 }} />
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    blob: { position: 'absolute', borderRadius: 999, opacity: 0.6 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 15 },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
    scrollContent: { paddingHorizontal: 20, paddingTop: 10 },
    card: { borderRadius: 24, overflow: 'hidden', marginBottom: 25, shadowColor: '#6366f1', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
    cardGradient: { padding: 25, alignItems: 'center' },
    avatarContainer: { marginBottom: 15, position: 'relative' },
    avatar: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', shadowColor: '#6366f1', shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
    avatarText: { fontSize: 32, fontWeight: 'bold', color: 'white' },
    onlineBadge: { position: 'absolute', bottom: 2, right: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: '#10b981', borderWidth: 3, borderColor: 'white' },
    name: { fontSize: 22, fontWeight: '800', color: '#1e293b', textAlign: 'center' },
    role: { fontSize: 14, color: '#6366f1', fontWeight: '600', marginTop: 4, letterSpacing: 0.5, textTransform: 'uppercase' },
    divider: { height: 1, backgroundColor: 'rgba(0,0,0,0.05)', width: '100%', marginVertical: 20 },
    infoRow: { flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 16 },
    infoIconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(99, 102, 241, 0.1)', alignItems: 'center', justifyContent: 'center' },
    infoLabel: { fontSize: 12, color: '#64748b', fontWeight: '500' },
    infoValue: { fontSize: 15, color: '#1e293b', fontWeight: '600', marginTop: 2 },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 15, marginLeft: 5 },
    actionCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.6)', marginBottom: 12, borderWidth: 1, borderColor: 'white' },
    actionIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    actionTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
    actionSub: { fontSize: 13, color: '#64748b', marginTop: 2 },
    version: { textAlign: 'center', color: '#94a3b8', fontSize: 12, marginTop: 30 }
});
