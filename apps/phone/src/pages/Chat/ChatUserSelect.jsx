import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Api from '../../api/Api';

const { width } = Dimensions.get('window');

// --- THEME CONSTANTS ---
const THEME = {
    glass: 'rgba(255, 255, 255, 0.75)',
    glassBorder: 'rgba(255, 255, 255, 0.9)',
    textDark: '#1e1b4b',
    textMedium: '#4338ca',
    accentStart: '#818cf8', // Periwinkle
    accentEnd: '#c084fc',   // Soft Purple
    shadow: '#6366f1',
};

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        <LinearGradient colors={['#eef2ff', '#e0e7ff', '#fae8ff']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        <View style={[styles.blob, { backgroundColor: '#818cf8', top: -100, left: -50, width: 400, height: 400, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#c084fc', bottom: 100, right: -100, width: 350, height: 350, opacity: 0.15 }]} />
    </View>
);

const GlassCard = ({ children, style, onPress }) => (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={[styles.glassCard, style]}>
        {children}
    </TouchableOpacity>
);

export default function ChatUserSelect({ navigation }) {
    const insets = useSafeAreaInsets();
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await Api.get('/chat/users');
            if (res.data && res.data.success) {
                setUsers(res.data.data);
                setFilteredUsers(res.data.data);
            }
        } catch (error) {
            console.error("Fetch Users Error:", error);
            Alert.alert("Error", "Could not load users.");
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (text) => {
        setSearch(text);
        if (text) {
            const lower = text.toLowerCase();
            setFilteredUsers(users.filter(u => u.name.toLowerCase().includes(lower) || u.email.toLowerCase().includes(lower)));
        } else {
            setFilteredUsers(users);
        }
    };

    const startChat = async (user) => {
        try {
            const res = await Api.post('/chat/conversations', { recipient_id: user.id });
            if (res.data && res.data.success) {
                const conversation = res.data.data;
                navigation.replace('ChatDetail', {
                    conversationId: conversation.id,
                    name: user.name
                });
            } else {
                Alert.alert("Error", "Could not start chat.");
            }
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Failed to start conversation.");
        }
    };

    const renderItem = ({ item }) => (
        <GlassCard onPress={() => startChat(item)} style={styles.userCard}>
            <LinearGradient
                colors={[THEME.accentStart, THEME.accentEnd]}
                style={styles.avatar}
            >
                <Text style={styles.avatarText}>{item.name[0].toUpperCase()}</Text>
            </LinearGradient>

            <View style={styles.infoContainer}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.email}>{item.email}</Text>
            </View>

            <View style={styles.actionIcon}>
                <Feather name="chevron-right" size={20} color={THEME.textMedium} />
            </View>
        </GlassCard>
    );

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.glassIconBtn}>
                    <Feather name="x" size={24} color={THEME.textDark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>New Chat</Text>
                <View style={{ width: 44 }} />
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <View style={styles.glassSearch}>
                    <Feather name="search" size={20} color={THEME.textMedium} style={{ opacity: 0.6 }} />
                    <TextInput
                        style={styles.input}
                        placeholder="Search people..."
                        placeholderTextColor="#94a3b8"
                        value={search}
                        onChangeText={handleSearch}
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => handleSearch('')}>
                            <Feather name="x-circle" size={18} color={THEME.textMedium} style={{ opacity: 0.6 }} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* List */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={THEME.accentStart} />
                </View>
            ) : (
                <FlatList
                    data={filteredUsers}
                    renderItem={renderItem}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View style={styles.center}>
                            <Text style={styles.emptyText}>No users found</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    blob: { position: 'absolute', borderRadius: 999, transform: [{ scale: 1.2 }] },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50 },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 15, zIndex: 10 },
    glassIconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: THEME.textDark },

    // Search
    searchContainer: { paddingHorizontal: 24, paddingBottom: 20 },
    glassSearch: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.glass, borderRadius: 20, paddingHorizontal: 16, height: 50, borderWidth: 1, borderColor: THEME.glassBorder, shadowColor: THEME.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    input: { flex: 1, marginLeft: 12, fontSize: 16, color: THEME.textDark, height: '100%' },

    // List
    listContent: { padding: 24, paddingTop: 0 },

    // User Card
    glassCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: THEME.glass,
        padding: 16,
        borderRadius: 24,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: THEME.glassBorder,
        shadowColor: THEME.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    userCard: { marginBottom: 12 },

    avatar: { width: 48, height: 48, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    avatarText: { fontSize: 18, fontWeight: '700', color: 'white' },

    infoContainer: { flex: 1 },
    name: { fontSize: 16, fontWeight: '700', color: THEME.textDark, marginBottom: 2 },
    email: { fontSize: 13, color: '#64748b' },

    actionIcon: { width: 32, height: 32, borderRadius: 12, backgroundColor: 'rgba(241, 245, 249, 0.5)', alignItems: 'center', justifyContent: 'center' },

    emptyText: { color: '#94a3b8', fontSize: 16, fontWeight: '600' },
});