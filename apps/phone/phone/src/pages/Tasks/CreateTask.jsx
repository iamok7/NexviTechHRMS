import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator, Modal, FlatList, Platform, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import Api from '../../api/Api';
import moment from 'moment';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';

const { width } = Dimensions.get('window');

// --- THEME CONSTANTS ---
const THEME = {
    glass: 'rgba(255, 255, 255, 0.65)',
    glassBorder: 'rgba(255, 255, 255, 0.8)',
    textDark: '#1e1b4b', // Indigo 950
    textMedium: '#4338ca', // Indigo 700
    textLight: '#818cf8', // Indigo 400
    accentStart: '#818cf8', // Periwinkle
    accentEnd: '#c084fc',   // Soft Purple
    shadow: 'rgba(99, 102, 241, 0.15)',
};

// --- COMPONENTS ---

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        {/* Base Layer */}
        <LinearGradient colors={['#eef2ff', '#e0e7ff', '#fae8ff']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />

        {/* Floating Blobs (The "Liquid") */}
        <View style={[styles.blob, { backgroundColor: '#818cf8', top: -100, left: -50, width: 400, height: 400, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#c084fc', top: 100, right: -120, width: 350, height: 350, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#60a5fa', bottom: -50, left: -50, width: 300, height: 300, opacity: 0.12 }]} />
    </View>
);

const GlassContainer = ({ children, style }) => (
    <View style={[styles.glassCard, style]}>
        {children}
    </View>
);

const GradientPill = ({ active, label, onPress }) => {
    if (active) {
        return (
            <TouchableOpacity onPress={onPress} style={{ flex: 1 }}>
                <LinearGradient
                    colors={[THEME.accentStart, THEME.accentEnd]}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={styles.prioBtnActive}
                >
                    <Text style={[styles.prioText, { color: 'white', fontWeight: '700' }]}>{label}</Text>
                </LinearGradient>
            </TouchableOpacity>
        );
    }
    return (
        <TouchableOpacity onPress={onPress} style={styles.prioBtnInactive}>
            <Text style={styles.prioText}>{label}</Text>
        </TouchableOpacity>
    );
};

const PRIORITIES = ['Low', 'Medium', 'High'];

export default function CreateTask({ navigation, route }) {
    const insets = useSafeAreaInsets();
    const { userInfo } = useSelector(state => state.user) || {};
    const user = userInfo || {};
    const { task } = route.params || {};
    const isEditMode = !!task;

    // Form State
    const [title, setTitle] = useState(task?.title || '');
    const [description, setDescription] = useState(task?.description || '');
    const [priority, setPriority] = useState(task?.priority || 'Medium');
    const [assignee, setAssignee] = useState(task?.assignee_id ? { id: task.assignee_id, name: task.assignee_name } : null);
    const [selectedDate, setSelectedDate] = useState(task?.due_date ? new Date(task.due_date) : moment().add(1, 'days').toDate());
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Data State
    const [teamMembers, setTeamMembers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showAssigneeModal, setShowAssigneeModal] = useState(false);

    useFocusEffect(
        React.useCallback(() => {
            fetchTeam();
        }, [])
    );

    const fetchTeam = async () => {
        try {
            console.log("Fetching team for task assignment...");
            const res = await Api.get('/attendance/department-employees');
            if (res.data && res.data.success) {
                console.log(`Fetched ${res.data.data.length} employees.`);
                setTeamMembers(res.data.data);
            } else {
                console.log("Fetch team failed or empty:", res.data);
            }
        } catch (error) {
            console.log("Fetch Team Error:", error);
        }
    };

    const handleSubmit = async () => {
        if (!title.trim()) {
            Alert.alert("Required", "Please enter a task title.");
            return;
        }

        setLoading(true);
        try {
            const dueDate = moment(selectedDate).format('YYYY-MM-DD');
            const payload = {
                title,
                description,
                priority,
                due_date: dueDate,
                status: isEditMode ? task.status : "To Do",
                assignee_id: assignee ? assignee.id : null
            };

            let res;
            if (isEditMode) {
                res = await Api.put(`/tasks/${task.id}`, payload);
            } else {
                res = await Api.post('/tasks', payload);
            }

            if (res.data && res.data.success) {
                Alert.alert("Success", isEditMode ? "Task updated!" : "Task created!", [
                    { text: "OK", onPress: () => navigation.goBack() }
                ]);
            } else {
                Alert.alert("Error", res.data?.error?.message || "Failed to save task.");
            }
        } catch (error) {
            console.error("Save Task Error:", error);
            Alert.alert("Error", "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    const renderAssigneeModal = () => (
        <Modal
            visible={showAssigneeModal}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setShowAssigneeModal(false)}
        >
            <View style={styles.modalOverlay}>
                <View style={[styles.modalGlass, { paddingBottom: insets.bottom + 20 }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Assign Task</Text>
                        <TouchableOpacity onPress={() => setShowAssigneeModal(false)} style={styles.closeBtn}>
                            <Feather name="x" size={20} color={THEME.textMedium} />
                        </TouchableOpacity>
                    </View>

                    <FlatList
                        data={[
                            { id: 'self', name: `${user?.full_name || 'Me'} (Self)` },
                            { id: 'unassigned', name: 'Unassigned' },
                            ...teamMembers.map(m => ({
                                ...m,
                                name: m.name || m.full_name || `${m.first_name || ''} ${m.last_name || ''}`.trim()
                            }))
                        ]}
                        keyExtractor={item => item.id.toString()}
                        showsVerticalScrollIndicator={false}
                        renderItem={({ item }) => {
                            const isMe = item.id === 'self';
                            const isUnassigned = item.id === 'unassigned';

                            return (
                                <TouchableOpacity
                                    style={styles.assigneeOption}
                                    onPress={() => {
                                        if (isUnassigned) setAssignee(null);
                                        else if (isMe) setAssignee({ id: user?.id, name: user?.full_name });
                                        else setAssignee({ id: item.id, name: item.name || item.full_name });
                                        setShowAssigneeModal(false);
                                    }}
                                >
                                    <LinearGradient
                                        colors={isUnassigned ? ['#f1f5f9', '#f8fafc'] : ['#e0e7ff', '#ede9fe']}
                                        style={styles.avatarSmall}
                                    >
                                        {isUnassigned ? <Feather name="slash" size={14} color="#94a3b8" /> :
                                            <Text style={styles.avatarTextSmall}>{(item.name || item.full_name)?.[0] || '?'}</Text>}
                                    </LinearGradient>

                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.assigneeName}>{item.name || item.full_name || 'Unassigned'}</Text>
                                        {!isUnassigned && !isMe && <Text style={styles.assigneeSub}>{item.designation || 'Teammate'}</Text>}
                                    </View>

                                    {assignee?.id === (isMe ? user?.id : item.id) &&
                                        <LinearGradient colors={[THEME.accentStart, THEME.accentEnd]} style={styles.checkCircle}>
                                            <Feather name="check" size={12} color="white" />
                                        </LinearGradient>
                                    }
                                </TouchableOpacity>
                            );
                        }}
                    />
                </View>
            </View>
        </Modal>
    );

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.glassIconBtn}>
                    <Feather name="arrow-left" size={24} color={THEME.textDark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{isEditMode ? "Edit Task" : "New Task"}</Text>
                <TouchableOpacity onPress={handleSubmit} disabled={loading} style={styles.glassIconBtn}>
                    {loading ? <ActivityIndicator size="small" color={THEME.accentStart} /> :
                        <Feather name="check" size={24} color={THEME.textMedium} />
                    }
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>

                {/* Title Input */}
                <View style={styles.section}>
                    <GlassContainer style={styles.inputContainer}>
                        <TextInput
                            style={styles.titleInput}
                            placeholder="What needs to be done?"
                            value={title}
                            onChangeText={setTitle}
                            placeholderTextColor={THEME.textLight}
                            multiline
                        />
                    </GlassContainer>
                </View>

                {/* Assignee & Priority Row */}
                <View style={styles.row}>
                    {/* Assignee */}
                    <View style={{ flex: 1, marginRight: 12 }}>
                        <Text style={styles.label}>ASSIGNEE</Text>
                        <TouchableOpacity
                            onPress={() => setShowAssigneeModal(true)}
                        >
                            <GlassContainer style={styles.assigneeSelector}>
                                <View style={styles.assigneeContent}>
                                    <LinearGradient colors={['#e0e7ff', '#ede9fe']} style={styles.assigneeAvatar}>
                                        <Text style={styles.assigneeAvatarText}>{assignee ? assignee.name[0] : <Feather name="user" size={14} />}</Text>
                                    </LinearGradient>
                                    <Text numberOfLines={1} style={[styles.assigneeText, !assignee && { color: THEME.textLight }]}>
                                        {assignee ? assignee.name.split(' ')[0] : "Assign"}
                                    </Text>
                                </View>
                            </GlassContainer>
                        </TouchableOpacity>
                    </View>

                    {/* Priority */}
                    <View style={{ flex: 1.5 }}>
                        <Text style={styles.label}>PRIORITY</Text>
                        <GlassContainer style={styles.pillContainer}>
                            {PRIORITIES.map(p => (
                                <GradientPill
                                    key={p}
                                    label={p}
                                    active={priority === p}
                                    onPress={() => setPriority(p)}
                                />
                            ))}
                        </GlassContainer>
                    </View>
                </View>

                {/* Due Date */}
                <View style={styles.section}>
                    <View style={styles.rowBetween}>
                        <Text style={styles.label}>DUE DATE</Text>
                        <TouchableOpacity
                            onPress={() => setShowDatePicker(true)}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 4 }}
                        >
                            <Text style={styles.dateDisplay}>
                                {moment(selectedDate).format('MMMM Do, YYYY')}
                            </Text>
                            <Feather name="calendar" size={16} color={THEME.accentStart} />
                        </TouchableOpacity>
                    </View>
                    <GlassContainer style={styles.pillContainer}>
                        <GradientPill
                            label="Today"
                            active={moment(selectedDate).isSame(moment(), 'day')}
                            onPress={() => setSelectedDate(moment().toDate())}
                        />
                        <GradientPill
                            label="Tomorrow"
                            active={moment(selectedDate).isSame(moment().add(1, 'day'), 'day')}
                            onPress={() => setSelectedDate(moment().add(1, 'day').toDate())}
                        />
                        <GradientPill
                            label="Next Week"
                            active={moment(selectedDate).isSame(moment().add(7, 'days'), 'day')}
                            onPress={() => setSelectedDate(moment().add(7, 'days').toDate())}
                        />
                    </GlassContainer>

                    {showDatePicker && (
                        <DateTimePicker
                            value={selectedDate}
                            mode="date"
                            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                            onChange={(event, date) => {
                                setShowDatePicker(false);
                                if (date) setSelectedDate(date);
                            }}
                            minimumDate={new Date()}
                        />
                    )}
                </View>

                {/* Description */}
                <View style={styles.section}>
                    <Text style={styles.label}>DETAILS</Text>
                    <GlassContainer style={styles.textAreaContainer}>
                        <TextInput
                            style={styles.textArea}
                            placeholder="Add notes, context, or subtasks..."
                            value={description}
                            onChangeText={setDescription}
                            multiline
                            textAlignVertical="top"
                            placeholderTextColor={THEME.textLight}
                        />
                    </GlassContainer>
                </View>

            </ScrollView>

            <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
                <TouchableOpacity onPress={handleSubmit} disabled={loading} style={styles.createBtnWrapper}>
                    <LinearGradient
                        colors={[THEME.accentStart, THEME.accentEnd]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={styles.createBtn}
                    >
                        {loading ? <ActivityIndicator color="white" /> : (
                            <>
                                <Text style={styles.createBtnText}>{isEditMode ? "Update Task" : "Create Task"}</Text>
                                <Feather name={isEditMode ? "save" : "arrow-right"} size={20} color="white" style={{ opacity: 0.8 }} />
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
            </View>

            {renderAssigneeModal()}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },

    // Liquid Background Elements
    blob: { position: 'absolute', borderRadius: 999, transform: [{ scale: 1.2 }] },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 10, zIndex: 10 },
    glassIconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
    headerTitle: { fontSize: 20, fontWeight: '800', color: THEME.textDark, letterSpacing: -0.5 },

    // Layout
    form: { padding: 24, paddingBottom: 120 },
    section: { marginBottom: 24 },
    row: { flexDirection: 'row', marginBottom: 24 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },

    // Labels & Text
    label: { fontSize: 11, fontWeight: '800', color: THEME.textMedium, marginBottom: 8, letterSpacing: 1.2, opacity: 0.7 },
    dateDisplay: { fontSize: 13, fontWeight: '700', color: THEME.accentStart },

    // Glass Components
    glassCard: {
        backgroundColor: THEME.glass,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: THEME.glassBorder,
        shadowColor: THEME.accentStart,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 2,
    },
    inputContainer: { paddingHorizontal: 20, paddingVertical: 10 },
    titleInput: { fontSize: 22, fontWeight: '700', color: THEME.textDark, minHeight: 50 },

    // Assignee
    assigneeSelector: { padding: 6, height: 56, justifyContent: 'center' },
    assigneeContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    assigneeAvatar: { width: 40, height: 40, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    assigneeAvatarText: { fontSize: 14, fontWeight: '700', color: THEME.textMedium },
    assigneeText: { fontSize: 15, fontWeight: '600', color: THEME.textDark, flex: 1 },

    // Pills (Priority/Date)
    pillContainer: { flexDirection: 'row', padding: 6, height: 56, gap: 6, alignItems: 'center' },
    prioBtnInactive: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%', borderRadius: 14 },
    prioBtnActive: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%', borderRadius: 16, shadowColor: THEME.accentEnd, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    prioText: { fontSize: 13, fontWeight: '600', color: THEME.textLight },

    // Description
    textAreaContainer: { padding: 16 },
    textArea: { height: 120, fontSize: 16, color: THEME.textDark, lineHeight: 24 },

    // Footer Button
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 24 },
    createBtnWrapper: { shadowColor: THEME.accentStart, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10 },
    createBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, borderRadius: 24, gap: 10 },
    createBtnText: { fontSize: 18, fontWeight: '700', color: 'white' },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(30, 27, 75, 0.2)', justifyContent: 'flex-end' },
    modalGlass: {
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        maxHeight: '80%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20
    },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    modalTitle: { fontSize: 20, fontWeight: '800', color: THEME.textDark },
    closeBtn: { padding: 8, backgroundColor: '#f1f5f9', borderRadius: 50 },
    assigneeOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.03)', gap: 16 },
    avatarSmall: { width: 44, height: 44, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    avatarTextSmall: { fontSize: 16, fontWeight: '700', color: THEME.textMedium },
    assigneeName: { fontSize: 16, fontWeight: '600', color: THEME.textDark },
    assigneeSub: { fontSize: 13, color: THEME.textLight, marginTop: 2 },
    checkCircle: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});