import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Dimensions, Alert, Image, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Api from '../../api/Api';

const { width } = Dimensions.get('window');

// Enhanced Liquid Background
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

export default function AttendanceUpload({ navigation }) {
    const insets = useSafeAreaInsets();

    // State
    const [employees, setEmployees] = useState([]);
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // NEW: OT Hours State
    const [otHours, setOtHours] = useState({}); // { employeeId: "1.5" }

    // Animation for Bottom Bar
    const slideAnim = useState(new Animated.Value(200))[0];

    // Hide Native Header
    React.useLayoutEffect(() => {
        navigation.setOptions({ headerShown: false });
    }, [navigation]);



    // Filter Employees Logic
    const filteredEmployees = employees.filter(emp => {
        const fullName = `${emp.first_name} ${emp.last_name || ''}`.toLowerCase();
        return fullName.includes(searchQuery.toLowerCase());
    });

    // Toggle Selection
    const toggleSelection = (id) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        setSelectedIds(newSet);
    };

    // Select All (Filtered Aware)
    const selectAll = () => {
        const allVisibleIds = filteredEmployees.map(e => e.id);
        const allSelected = allVisibleIds.length > 0 && allVisibleIds.every(id => selectedIds.has(id));

        const newSet = new Set(selectedIds);

        if (allSelected) {
            // Unselect visible
            allVisibleIds.forEach(id => newSet.delete(id));
        } else {
            // Select visible
            allVisibleIds.forEach(id => newSet.add(id));
        }
        setSelectedIds(newSet);
    };

    useEffect(() => {
        if (selectedIds.size > 0) {
            Animated.spring(slideAnim, {
                toValue: 0,
                friction: 8,
                useNativeDriver: true
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: 200, // Slide down out of view
                duration: 200,
                useNativeDriver: true
            }).start();
        }
    }, [selectedIds.size]);

    // Helper for Local Date YYYY-MM-DD
    const getLocalYYYYMMDD = () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        setLoading(true);
        try {
            // Pass local date to ensure we see what we mark
            const dateStr = getLocalYYYYMMDD();
            const res = await Api.get(`/attendance/department-employees?date=${dateStr}`);
            if (res.data && res.data.success) {
                setEmployees(res.data.data);
                // Initialize OT Hours from backend
                const initialOt = {};
                res.data.data.forEach(emp => {
                    if (emp.ot_hours) {
                        initialOt[emp.id] = String(emp.ot_hours);
                    }
                });
                setOtHours(initialOt);
            }
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Failed to fetch team members");
        } finally {
            setLoading(false);
        }
    };

    // ... existing filters ...

    // NEW: Bulk Save OT Logic
    const handleBulkSaveOT = async () => {
        const itemsToSave = [];
        Object.keys(otHours).forEach(empId => {
            const val = otHours[empId];
            if (val && !isNaN(parseFloat(val))) {
                itemsToSave.push({
                    employee_id: parseInt(empId),
                    hours: parseFloat(val)
                });
            }
        });

        if (itemsToSave.length === 0) {
            Alert.alert("No Data", "Please enter OT hours first.");
            return;
        }

        try {
            const res = await Api.post('/attendance/overtime-bulk', {
                date: getLocalYYYYMMDD(), // Use Local Date
                items: itemsToSave
            });

            if (res.data && res.data.success) {
                Alert.alert("Success", `Saved OT for ${res.data.data.processed} employees!`, [
                    { text: "OK", onPress: () => fetchEmployees() } // Refresh
                ]);
            }
        } catch (error) {
            console.error("Bulk OT Error:", error);
            Alert.alert("Error", "Failed to save overtime");
        }
    };

    // Mark Attendance
    const handleMarkAttendance = async (status) => {
        if (selectedIds.size === 0) return;

        setSubmitting(true);
        try {
            const payload = {
                employee_ids: Array.from(selectedIds),
                status: status,
                date: getLocalYYYYMMDD() // Use Local Date
            };

            const res = await Api.post('/attendance/mark-bulk', payload);

            if (res.data && res.data.success) {
                Alert.alert("Success", `Marked ${res.data.data.processed} as ${status}`, [
                    {
                        text: "OK", onPress: () => {
                            setSelectedIds(new Set()); // Clear selection
                            fetchEmployees(); // Refresh list to see updates
                        }
                    }
                ]);
            }
        } catch (error) {
            console.error(error);
            Alert.alert("Failed", "Could not mark attendance.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            {/* Glass Header */}
            <BlurView intensity={80} tint="light" style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Feather name="arrow-left" size={24} color="#1e293b" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mark Attendance</Text>

                {/* NEW: Bulk Save Button (replacing select all or next to it?) */}
                {/* User asked for "Top Left" but back button is there. Let's put it next to Select All or replace it? */}
                {/* User pattern: "move save button to top left one button for all entered data". 
                   "Top Left" usually means where back button is. Maybe "Top Right"? 
                   Let's place it at Top Right, maybe replacing "Select All" or stacking. 
                   Actually, let's put it next to "Select All" button in a row. 
                */}
                {/* Header Actions */}
                <View style={styles.headerActions}>
                    <TouchableOpacity
                        onPress={handleBulkSaveOT}
                        style={styles.saveOtBtn}
                        activeOpacity={0.8}
                    >
                        <Feather name="save" size={16} color="white" style={{ marginRight: 6 }} />
                        <Text style={styles.saveOtText}>Save OT</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={selectAll}
                        style={styles.selectBtn}
                        activeOpacity={0.6}
                    >
                        <Text style={styles.selectAllText}>
                            {filteredEmployees.length > 0 && filteredEmployees.every(e => selectedIds.has(e.id)) ? 'Unselect' : 'Select'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </BlurView>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <View style={styles.searchWrapper}>
                    <Feather name="search" size={20} color="#94a3b8" style={{ marginRight: 10 }} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search employees..."
                        placeholderTextColor="#94a3b8"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                            <Feather name="x-circle" size={18} color="#94a3b8" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Stats / Date Header */}
            <View style={styles.subHeader}>
                <View>
                    <Text style={styles.dateLabel}>TODAY</Text>
                    <Text style={styles.dateValue}>
                        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                    </Text>
                </View>
                <View style={styles.countBadge}>
                    <Text style={styles.countText}>{filteredEmployees.length} Members</Text>
                </View>
            </View>

            {/* Content List */}
            {loading ? (
                <View style={[styles.centerContainer, { paddingTop: 100 }]}>
                    <Feather name="loader" size={24} color="#64748b" />
                    <Text style={{ marginTop: 10, color: '#64748b' }}>Loading Team...</Text>
                </View>
            ) : filteredEmployees.length === 0 ? (
                <View style={[styles.centerContainer, { paddingTop: 100 }]}>
                    <Text style={{ color: '#64748b' }}>No team members found.</Text>
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                >
                    {filteredEmployees.map((emp) => {
                        const isSelected = selectedIds.has(emp.id);
                        const isPresent = emp.status === 'Present';
                        const isAbsent = emp.status === 'Absent';

                        return (
                            <TouchableOpacity
                                key={emp.id}
                                style={[
                                    styles.empCard,
                                    isSelected && styles.empCardSelected
                                ]}
                                onPress={() => toggleSelection(emp.id)}
                                activeOpacity={0.8}
                            >
                                <LinearGradient
                                    colors={isSelected ? ['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.95)'] : ['rgba(255,255,255,0.6)', 'rgba(255,255,255,0.4)']}
                                    style={styles.cardGradient}
                                >
                                    <View style={styles.row}>
                                        {/* Checkbox */}
                                        <View style={[styles.checkbox, isSelected && styles.checkboxActive]}>
                                            {isSelected && <Feather name="check" size={12} color="white" />}
                                        </View>

                                        {/* Avatar */}
                                        <View style={[styles.avatar, { backgroundColor: isSelected ? '#e0e7ff' : '#f8fafc' }]}>
                                            <Text style={[styles.avatarText, { color: isSelected ? '#4f46e5' : '#64748b' }]}>
                                                {emp.first_name[0]}{emp.last_name ? emp.last_name[0] : ''}
                                            </Text>
                                        </View>

                                        {/* Info */}
                                        <View style={styles.info}>
                                            <Text style={[styles.name, isSelected && { color: '#4f46e5' }]}>
                                                {emp.first_name} {emp.last_name}
                                            </Text>
                                            <Text style={styles.role}>{emp.designation || 'Employee'}</Text>
                                        </View>

                                        {/* OT Section (Modified: No Save Button) */}
                                        <View style={styles.otContainer}>
                                            <TextInput
                                                style={styles.otInput}
                                                placeholder="OT"
                                                placeholderTextColor="#94a3b8"
                                                keyboardType="numeric"
                                                value={otHours[emp.id] || ''}
                                                onChangeText={(text) => setOtHours(prev => ({ ...prev, [emp.id]: text }))}
                                                maxLength={4}
                                            />
                                        </View>

                                        {/* Status Indicator */}
                                        {isPresent && (
                                            <BlurView intensity={20} tint="light" style={[styles.statusBadge, styles.badgePresent]}>
                                                <Text style={[styles.statusText, styles.textPresent]}>In</Text>
                                            </BlurView>
                                        )}
                                        {isAbsent && (
                                            <BlurView intensity={20} tint="light" style={[styles.statusBadge, styles.badgeAbsent]}>
                                                <Text style={[styles.statusText, styles.textAbsent]}>Out</Text>
                                            </BlurView>
                                        )}

                                    </View>
                                </LinearGradient>
                            </TouchableOpacity>
                        );
                    })}
                    <View style={{ height: 120 }} />
                </ScrollView>
            )}

            {/* Floating Glass Action Bar */}
            <Animated.View
                style={[
                    styles.bottomBarContainer,
                    { transform: [{ translateY: slideAnim }], bottom: insets.bottom + 10 }
                ]}
            >
                <BlurView intensity={90} tint="dark" style={styles.bottomBar}>
                    <View style={styles.barContent}>
                        <View>
                            <Text style={styles.selectionLabel}>SELECTION</Text>
                            <Text style={styles.selectedCount}>{selectedIds.size} Employees</Text>
                        </View>

                        <View style={styles.actions}>
                            <TouchableOpacity
                                onPress={() => handleMarkAttendance('Absent')}
                                style={[styles.actionBtn, styles.btnAbsent]}
                                activeOpacity={0.8}
                            >
                                <Feather name="x" size={18} color="#ef4444" style={{ marginRight: 6 }} />
                                <Text style={[styles.actionText, { color: '#ef4444' }]}>Absent</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => handleMarkAttendance('Present')}
                                style={[styles.actionBtn, styles.btnPresent]}
                                activeOpacity={0.8}
                            >
                                <Feather name="check" size={18} color="white" style={{ marginRight: 6 }} />
                                <Text style={[styles.actionText, { color: 'white' }]}>Present</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </BlurView>
            </Animated.View>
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
        transform: [{ scale: 1.1 }]
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.3)',
        zIndex: 10,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1e293b',
        letterSpacing: 0.5,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 0, // Don't shrink buttons
    },
    saveOtBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#4f46e5',
        paddingVertical: 8,
        paddingHorizontal: 10, // Compact
        borderRadius: 10,
        marginRight: 8,
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    saveOtText: {
        color: 'white',
        fontWeight: '700',
        fontSize: 12, // Compact
    },
    selectBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 10, // Compact
        backgroundColor: 'rgba(255,255,255,0.8)', // More opaque
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    selectAllText: {
        color: '#4f46e5',
        fontWeight: '700',
        fontSize: 12,
    },
    // Search Bar
    searchContainer: {
        paddingHorizontal: 20,
        marginTop: 15,
        marginBottom: 5,
    },
    searchWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        borderWidth: 1,
        borderColor: 'white',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 50,
        shadowColor: '#64748b',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: '#1e293b',
    },
    subHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        paddingHorizontal: 24,
        marginTop: 15, // Adjusted margin
        marginBottom: 10,
    },
    dateLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#94a3b8',
        letterSpacing: 1,
        marginBottom: 4,
    },
    dateValue: {
        fontSize: 20,
        fontWeight: '800',
        color: '#334155',
    },
    countBadge: {
        backgroundColor: 'rgba(255,255,255,0.6)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'white',
    },
    countText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#64748b',
    },
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    centerContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    empCard: {
        marginBottom: 12,
        borderRadius: 20,
        shadowColor: '#64748b',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    empCardSelected: {
        shadowColor: '#4f46e5',
        shadowOpacity: 0.15,
        shadowRadius: 12,
        transform: [{ scale: 1.01 }]
    },
    cardGradient: {
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: 'white',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: '#cbd5e1',
        marginRight: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxActive: {
        backgroundColor: '#4f46e5',
        borderColor: '#4f46e5',
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.5)',
    },
    avatarText: {
        fontWeight: '800',
        fontSize: 16,
    },
    info: {
        flex: 1,
    },
    name: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1e293b',
        marginBottom: 2,
    },
    role: {
        fontSize: 12,
        fontWeight: '500',
        color: '#64748b',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        marginLeft: 10,
        borderWidth: 1,
    },
    badgePresent: {
        backgroundColor: 'rgba(220, 252, 231, 0.6)', // green-100 with blur
        borderColor: '#86efac',
    },
    badgeAbsent: {
        backgroundColor: 'rgba(254, 226, 226, 0.6)', // red-100 with blur
        borderColor: '#fca5a5',
    },
    statusText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    textPresent: {
        color: '#15803d',
    },
    textAbsent: {
        color: '#b91c1c',
    },

    // OT Styles (New)
    otContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 10,
        backgroundColor: 'rgba(255,255,255,0.5)',
        borderRadius: 8,
        padding: 4,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.8)',
    },
    otInput: {
        width: 30,
        height: 24,
        fontSize: 12,
        fontWeight: '700',
        textAlign: 'center',
        color: '#334155',
        marginRight: 4,
    },
    otSaveBtn: {
        backgroundColor: '#4f46e5',
        width: 24,
        height: 24,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Bottom Bar
    bottomBarContainer: {
        position: 'absolute',
        left: 12, // More width
        right: 12,
        // Bottom is dynamic
    },
    bottomBar: {
        borderRadius: 35,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        shadowColor: 'black',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    barContent: {
        paddingVertical: 12,
        paddingHorizontal: 16, // Reduced padding
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
    },
    selectionLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: '#94a3b8',
        marginBottom: 2,
        letterSpacing: 0.5,
    },
    selectedCount: {
        color: 'white',
        fontWeight: '800',
        fontSize: 15, // Slightly smaller
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16, // Compact padding
        borderRadius: 100, // Pill shape
        marginLeft: 8, // Tighter spacing
    },
    btnAbsent: {
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.5)',
    },
    btnPresent: {
        backgroundColor: '#10b981',
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 4,
    },
    actionText: {
        fontWeight: '700',
        fontSize: 13, // Slightly smaller text
    },
});
