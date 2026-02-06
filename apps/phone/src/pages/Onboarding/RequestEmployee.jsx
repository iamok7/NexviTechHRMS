import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator, Modal, FlatList } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Api from '../../api/Api';
import * as DocumentPicker from 'expo-document-picker';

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

export default function RequestEmployee({ navigation }) {
    const insets = useSafeAreaInsets();

    // Form State
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        designation_id: null,
        department_id: null
    });

    // Masters Data
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);


    // ... 

    // UI State
    const [loading, setLoading] = useState(false);
    const [deptModal, setDeptModal] = useState(false);
    const [desigModal, setDesigModal] = useState(false);
    const [documents, setDocuments] = useState([]);

    const pickDocument = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['image/*', 'application/pdf'],
                copyToCacheDirectory: true,
                multiple: true
            });

            if (!result.canceled && result.assets) {
                setDocuments(prev => [...prev, ...result.assets]);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const removeDocument = (index) => {
        setDocuments(docs => docs.filter((_, i) => i !== index));
    };

    useEffect(() => {
        fetchMasters();
    }, []);

    const fetchMasters = async () => {
        setLoading(true);
        try {
            console.log("Fetching departments...");
            const deptRes = await Api.get('/master/departments');
            console.log("Departments response:", JSON.stringify(deptRes.data));
            if (deptRes.data && deptRes.data.success) {
                setDepartments(deptRes.data.data);
            } else {
                console.error("Departments fetch failed:", deptRes.data);
            }

            console.log("Fetching designations...");
            const desigRes = await Api.get('/master/designations');
            console.log("Designations response:", JSON.stringify(desigRes.data));
            if (desigRes.data && desigRes.data.success) {
                setDesignations(desigRes.data.data);
            } else {
                console.error("Designations fetch failed:", desigRes.data);
            }

        } catch (error) {
            console.error("Fetch Masters Error Details:", error);
            if (error.response) {
                console.error("Response Status:", error.response.status);
                console.error("Response Data:", error.response.data);
            }
            Alert.alert("Error", "Failed to load options. Check console.");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        // Validation
        if (!formData.first_name || !formData.email || !formData.department_id || !formData.designation_id) {
            Alert.alert("Missing Fields", "Please fill all required fields marked with *");
            return;
        }

        setLoading(true);
        try {
            const data = new FormData();
            data.append('first_name', formData.first_name);
            data.append('last_name', formData.last_name);
            data.append('email', formData.email);
            data.append('phone', formData.phone);
            data.append('department_id', formData.department_id);
            data.append('designation_id', formData.designation_id);

            documents.forEach((doc, index) => {
                data.append('documents', {
                    uri: doc.uri,
                    type: doc.mimeType || 'application/octet-stream',
                    name: doc.name || `doc_${index}`
                });
            });

            const res = await Api.post('/onboarding/request', data, {
                headers: { 'Content-Type': 'multipart/form-data' },
                transformRequest: (data) => data // Prevent axios from stringifying FormData
            });

            if (res.data && res.data.success) {
                Alert.alert("Success", "Request sent to HR successfully!", [
                    { text: "OK", onPress: () => navigation.goBack() }
                ]);
            } else {
                Alert.alert("Error", res.data?.error?.message || "Failed to send request.");
            }
        } catch (error) {
            console.error("Submit Error:", error);
            const msg = error.response?.data?.error?.message || error.message || "Something went wrong.";
            Alert.alert("Error", msg);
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

            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.glassIconBtn}>
                    <Feather name="arrow-left" size={24} color={THEME.textDark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>New Employee Request</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionTitle}>Candidate Details</Text>

                <GlassContainer style={styles.inputGroup}>
                    <View style={styles.inputRow}>
                        <Feather name="user" size={18} color={THEME.textLight} />
                        <TextInput
                            style={styles.input}
                            placeholder="First Name *"
                            placeholderTextColor="#94a3b8"
                            value={formData.first_name}
                            onChangeText={t => setFormData({ ...formData, first_name: t })}
                        />
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.inputRow}>
                        <Feather name="user" size={18} color="transparent" />
                        <TextInput
                            style={styles.input}
                            placeholder="Last Name"
                            placeholderTextColor="#94a3b8"
                            value={formData.last_name}
                            onChangeText={t => setFormData({ ...formData, last_name: t })}
                        />
                    </View>
                </GlassContainer>

                <GlassContainer style={styles.inputGroup}>
                    <View style={styles.inputRow}>
                        <Feather name="mail" size={18} color={THEME.textLight} />
                        <TextInput
                            style={styles.input}
                            placeholder="Email Address *"
                            autoCapitalize="none"
                            keyboardType="email-address"
                            placeholderTextColor="#94a3b8"
                            value={formData.email}
                            onChangeText={t => setFormData({ ...formData, email: t })}
                        />
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.inputRow}>
                        <Feather name="phone" size={18} color={THEME.textLight} />
                        <TextInput
                            style={styles.input}
                            placeholder="Phone Number"
                            keyboardType="phone-pad"
                            placeholderTextColor="#94a3b8"
                            value={formData.phone}
                            onChangeText={t => setFormData({ ...formData, phone: t })}
                        />
                    </View>
                </GlassContainer>

                <Text style={styles.sectionTitle}>Position Details</Text>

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

                <Text style={styles.sectionTitle}>Documents (Optional)</Text>
                <GlassContainer style={{ padding: 16 }}>
                    {documents.map((doc, index) => (
                        <View key={index} style={styles.docItem}>
                            <Feather name="file-text" size={20} color={THEME.textMedium} />
                            <Text style={styles.docName} numberOfLines={1}>{doc.name}</Text>
                            <TouchableOpacity onPress={() => removeDocument(index)}>
                                <Feather name="x" size={18} color="#ef4444" />
                            </TouchableOpacity>
                        </View>
                    ))}

                    <TouchableOpacity style={styles.uploadBtn} onPress={pickDocument}>
                        <Feather name="paperclip" size={18} color={THEME.textMedium} />
                        <Text style={styles.uploadText}>Attach Documents</Text>
                    </TouchableOpacity>
                </GlassContainer>

            </ScrollView>

            {/* Footer Button */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
                <TouchableOpacity onPress={handleSubmit} disabled={loading} style={styles.submitWrapper}>
                    <LinearGradient
                        colors={[THEME.accentStart, THEME.accentEnd]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={styles.submitBtn}
                    >
                        {loading ? <ActivityIndicator color="white" /> : (
                            <>
                                <Text style={styles.submitText}>Submit Request</Text>
                                <Feather name="send" size={20} color="white" />
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
            </View>

            {/* Modals */}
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

    form: { padding: 24, paddingBottom: 120 },
    sectionTitle: { fontSize: 13, fontWeight: '800', color: '#94a3b8', letterSpacing: 1, marginBottom: 12, marginTop: 8 },

    glassCard: {
        backgroundColor: THEME.glass,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: THEME.glassBorder,
        marginBottom: 20,
        overflow: 'hidden'
    },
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

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '70%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 18, fontWeight: '800', color: THEME.textDark },
    closeBtn: { padding: 8, backgroundColor: '#f1f5f9', borderRadius: 50 },
    modalItem: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    modalItemText: { fontSize: 16, fontWeight: '600', color: '#334155' },

    docItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', padding: 10, borderRadius: 12, marginBottom: 8, gap: 10 },
    docName: { flex: 1, fontSize: 14, color: '#334155' },
    uploadBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#e0e7ff', borderStyle: 'dashed', gap: 8, marginTop: 8 },
    uploadText: { fontSize: 14, fontWeight: '600', color: THEME.textMedium },
});
