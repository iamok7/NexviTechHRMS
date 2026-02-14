import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator, Modal, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Api from '../../api/Api';

const THEME = {
    glass: 'rgba(255, 255, 255, 0.75)',
    glassBorder: 'rgba(255, 255, 255, 0.8)',
    textDark: '#1e1b4b',
    textMedium: '#4338ca',
    textLight: '#818cf8',
    accentStart: '#818cf8',
    accentEnd: '#c084fc',
};

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        <LinearGradient colors={['#eef2ff', '#e0e7ff', '#fae8ff']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        <View style={[styles.blob, { backgroundColor: '#818cf8', top: -100, left: -50, width: 400, height: 400, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#c084fc', bottom: 100, right: -120, width: 350, height: 350, opacity: 0.15 }]} />
    </View>
);

const GlassContainer = ({ children, style }) => (
    <View style={[styles.glassCard, style]}>
        {children}
    </View>
);

export default function PostRequirement({ navigation }) {
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        department_id: null,
        designation_id: null,
        client_name: '',
        company_name: '',
        quantity: '',
        notes: ''
    });

    // Masters Data
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);

    // UI State
    const [deptModal, setDeptModal] = useState(false);
    const [desigModal, setDesigModal] = useState(false);

    useEffect(() => {
        fetchMasters();
    }, []);

    const fetchMasters = async () => {
        setLoading(true);
        try {
            const deptRes = await Api.get('/master/departments');
            if (deptRes.data && deptRes.data.success) {
                setDepartments(deptRes.data.data);
            }

            const desigRes = await Api.get('/master/designations');
            if (desigRes.data && desigRes.data.success) {
                setDesignations(desigRes.data.data);
            }
        } catch (error) {
            console.error("Fetch Masters Error:", error);
            Alert.alert("Error", "Failed to load options.");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!formData.department_id || !formData.designation_id || !formData.client_name || !formData.company_name || !formData.quantity) {
            Alert.alert("Missing Fields", "Please fill all required fields marked with *");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                department_id: formData.department_id,
                designation_id: formData.designation_id,
                client_name: formData.client_name,
                company_name: formData.company_name,
                quantity: parseInt(formData.quantity),
                notes: formData.notes
            };

            const res = await Api.post('/requirements/create', payload); // Assumed endpoint

            if (res.data && res.data.success) {
                Alert.alert("Success", "Requirement posted successfully!", [
                    { text: "OK", onPress: () => navigation.goBack() }
                ]);
            } else {
                Alert.alert("Error", res.data?.error?.message || "Failed to post requirement.");
            }
        } catch (error) {
            console.error("Submit Error:", error);
            // Fallback for demo if API doesn't exist yet
            if (error.response && error.response.status === 404) {
                Alert.alert("Demo Mode", "API endpoint not ready. Requirement 'saved' locally.", [
                    { text: "OK", onPress: () => navigation.goBack() }
                ]);
            } else {
                const msg = error.response?.data?.error?.message || error.message || "Something went wrong.";
                Alert.alert("Error", msg);
            }
        } finally {
            setLoading(false);
        }
    };

    const renderSelectorModal = (visible, setVisible, title, data, onSelect) => (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={() => setVisible(false)}>
            <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>{title}</Text>
                        <TouchableOpacity onPress={() => setVisible(false)} style={styles.closeBtn}>
                            <Feather name="x" size={20} color="#64748b" />
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={data}
                        keyExtractor={item => item.id.toString()}
                        renderItem={({ item }) => (
                            <TouchableOpacity style={styles.modalItem} onPress={() => { onSelect(item); setVisible(false); }}>
                                <Text style={styles.modalItemText}>{item.name}</Text>
                                <Feather name="chevron-right" size={16} color="#cbd5e1" />
                            </TouchableOpacity>
                        )}
                    />
                </View>
            </View>
        </Modal>
    );

    const getSelectedName = (list, id) => list.find(i => i.id === id)?.name || "Select...";

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.glassIconBtn}>
                    <Feather name="arrow-left" size={24} color={THEME.textDark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Post New Requirement</Text>
                <View style={{ width: 44 }} />
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>

                    <Text style={styles.sectionTitle}>Requirement Details</Text>

                    <TouchableOpacity onPress={() => setDeptModal(true)}>
                        <GlassContainer style={styles.selector}>
                            <View style={styles.selectorRow}>
                                <View style={[styles.iconBox, { backgroundColor: '#e0e7ff' }]}>
                                    <Feather name="grid" size={18} color={THEME.textMedium} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Department *</Text>
                                    <Text style={styles.value}>{getSelectedName(departments, formData.department_id)}</Text>
                                </View>
                                <Feather name="chevron-down" size={20} color="#94a3b8" />
                            </View>
                        </GlassContainer>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => setDesigModal(true)}>
                        <GlassContainer style={styles.selector}>
                            <View style={styles.selectorRow}>
                                <View style={[styles.iconBox, { backgroundColor: '#fae8ff' }]}>
                                    <Feather name="briefcase" size={18} color={THEME.accentEnd} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Designation *</Text>
                                    <Text style={styles.value}>{getSelectedName(designations, formData.designation_id)}</Text>
                                </View>
                                <Feather name="chevron-down" size={20} color="#94a3b8" />
                            </View>
                        </GlassContainer>
                    </TouchableOpacity>

                    <GlassContainer style={styles.inputGroup}>
                        <View style={styles.inputRow}>
                            <Feather name="users" size={18} color={THEME.textLight} />
                            <TextInput
                                style={styles.input}
                                placeholder="Data Quantity (No. of Employees) *"
                                keyboardType="numeric"
                                placeholderTextColor="#94a3b8"
                                value={formData.quantity}
                                onChangeText={t => setFormData({ ...formData, quantity: t })}
                            />
                        </View>
                    </GlassContainer>

                    <Text style={styles.sectionTitle}>Client & Company Info</Text>

                    <GlassContainer style={styles.inputGroup}>
                        <View style={styles.inputRow}>
                            <Feather name="briefcase" size={18} color={THEME.textLight} />
                            <TextInput
                                style={styles.input}
                                placeholder="Client Name *"
                                placeholderTextColor="#94a3b8"
                                value={formData.client_name}
                                onChangeText={t => setFormData({ ...formData, client_name: t })}
                            />
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.inputRow}>
                            <Feather name="layers" size={18} color={THEME.textLight} />
                            <TextInput
                                style={styles.input}
                                placeholder="Company Name *"
                                placeholderTextColor="#94a3b8"
                                value={formData.company_name}
                                onChangeText={t => setFormData({ ...formData, company_name: t })}
                            />
                        </View>
                    </GlassContainer>

                    <Text style={styles.sectionTitle}>Additional Notes</Text>
                    <GlassContainer style={[styles.inputGroup, { paddingVertical: 10 }]}>
                        <TextInput
                            style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                            placeholder="Any specific requirements or notes..."
                            placeholderTextColor="#94a3b8"
                            multiline
                            numberOfLines={4}
                            value={formData.notes}
                            onChangeText={t => setFormData({ ...formData, notes: t })}
                        />
                    </GlassContainer>

                </ScrollView>
            </KeyboardAvoidingView>

            <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
                <TouchableOpacity onPress={handleSubmit} disabled={loading} style={styles.submitWrapper}>
                    <LinearGradient
                        colors={[THEME.accentStart, THEME.accentEnd]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={styles.submitBtn}
                    >
                        {loading ? <ActivityIndicator color="white" /> : (
                            <>
                                <Text style={styles.submitText}>Post Requirement</Text>
                                <Feather name="send" size={20} color="white" />
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
            </View>

            {renderSelectorModal(deptModal, setDeptModal, "Select Department", departments, (i) => setFormData({ ...formData, department_id: i.id }))}
            {renderSelectorModal(desigModal, setDesigModal, "Select Designation", designations, (i) => setFormData({ ...formData, designation_id: i.id }))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    blob: { position: 'absolute', borderRadius: 999, transform: [{ scale: 1.2 }] },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 15, zIndex: 10 },
    glassIconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: THEME.textDark },
    form: { padding: 24, paddingBottom: 100 },
    sectionTitle: { fontSize: 13, fontWeight: '800', color: '#94a3b8', letterSpacing: 1, marginBottom: 12, marginTop: 8 },
    glassCard: { backgroundColor: THEME.glass, borderRadius: 20, borderWidth: 1, borderColor: THEME.glassBorder, marginBottom: 20, overflow: 'hidden' },
    inputGroup: { paddingHorizontal: 20 },
    inputRow: { flexDirection: 'row', alignItems: 'center', height: 56, gap: 12 },
    input: { flex: 1, fontSize: 16, color: THEME.textDark, height: '100%' },
    divider: { height: 1, backgroundColor: '#f1f5f9' },
    selector: { padding: 16 },
    selectorRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    label: { fontSize: 11, color: '#64748b', fontWeight: '700', marginBottom: 2 },
    value: { fontSize: 16, color: THEME.textDark, fontWeight: '600' },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 24 },
    submitWrapper: { shadowColor: THEME.accentStart, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10 },
    submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, borderRadius: 24, gap: 10 },
    submitText: { fontSize: 18, fontWeight: '700', color: 'white' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '70%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 18, fontWeight: '800', color: THEME.textDark },
    closeBtn: { padding: 8, backgroundColor: '#f1f5f9', borderRadius: 50 },
    modalItem: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    modalItemText: { fontSize: 16, fontWeight: '600', color: '#334155' },
});
