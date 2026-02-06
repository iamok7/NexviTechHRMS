import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Animated, Image, Dimensions, Platform, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Api from '../../api/Api';
import moment from 'moment';

const { width } = Dimensions.get('window');

// --- THEME CONSTANTS ---
const THEME = {
    glass: 'rgba(255, 255, 255, 0.70)',
    glassBorder: 'rgba(255, 255, 255, 0.8)',
    glassUnread: 'rgba(255, 255, 255, 0.95)',
    textDark: '#1e1b4b',
    textMedium: '#4338ca',
    textLight: '#818cf8',
    accentStart: '#818cf8', // Periwinkle
    accentEnd: '#c084fc',   // Soft Purple
    shadow: '#6366f1',
};

// --- COMPONENTS ---

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        <LinearGradient colors={['#eef2ff', '#e0e7ff', '#fae8ff']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        <View style={[styles.blob, { backgroundColor: '#818cf8', top: -120, right: -100, width: 450, height: 450, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#c084fc', bottom: 100, left: -100, width: 350, height: 350, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#60a5fa', bottom: -80, right: -50, width: 300, height: 300, opacity: 0.12 }]} />
    </View>
);

// Dynamic Island Style Toast
const NotificationToast = ({ message, visible, insets }) => {
    const slideAnim = useRef(new Animated.Value(-100)).current;

    useEffect(() => {
        if (visible) {
            Animated.spring(slideAnim, { toValue: insets.top + 10, friction: 6, useNativeDriver: true }).start();
        } else {
            Animated.timing(slideAnim, { toValue: -100, duration: 300, useNativeDriver: true }).start();
        }
    }, [visible]);

    return (
        <Animated.View style={[styles.toastContainer, { transform: [{ translateY: slideAnim }] }]}>
            <BlurView intensity={80} tint="dark" style={styles.toastBlur}>
                <View style={styles.toastIconBubble}>
                    <Feather name="message-circle" size={16} color="white" />
                </View>
                <Text style={styles.toastText}>{message}</Text>
            </BlurView>
        </Animated.View>
    );
};

const ChatCard = ({ item, onPress }) => {
    const otherUser = item.participants?.[0] || { name: 'Unknown' };
    const lastMsg = item.last_message?.content || 'No messages yet';
    const isUnread = item.unread_count > 0;

    // Animate scale on press could be added here

    return (
        <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={styles.cardWrapper}>
            <View style={[styles.glassCard, isUnread && styles.glassCardUnread]}>

                {/* Avatar */}
                <View style={styles.avatarContainer}>
                    <LinearGradient
                        colors={isUnread ? [THEME.accentStart, THEME.accentEnd] : ['#e0e7ff', '#ede9fe']}
                        style={styles.avatar}
                    >
                        <Text style={[styles.avatarText, isUnread && { color: 'white' }]}>
                            {otherUser.name ? otherUser.name[0].toUpperCase() : '?'}
                        </Text>
                    </LinearGradient>
                    {/* Online Dot (Simulation) */}
                    <View style={styles.onlineDot} />
                </View>

                {/* Content */}
                <View style={styles.contentContainer}>
                    <View style={styles.rowBetween}>
                        <Text style={[styles.name, isUnread && styles.nameUnread]} numberOfLines={1}>
                            {otherUser.name}
                        </Text>
                        <Text style={[styles.time, isUnread && styles.timeUnread]}>
                            {item.updated_at ? moment(item.updated_at).fromNow(true) : ''}
                        </Text>
                    </View>

                    <View style={styles.rowBetween}>
                        <Text style={[styles.message, isUnread && styles.messageUnread]} numberOfLines={1}>
                            {lastMsg}
                        </Text>

                        {isUnread && (
                            <LinearGradient
                                colors={[THEME.accentStart, THEME.accentEnd]}
                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                style={styles.badge}
                            >
                                <Text style={styles.badgeText}>{item.unread_count}</Text>
                            </LinearGradient>
                        )}
                    </View>
                </View>

                {/* Subtle Glow for Unread */}
                {isUnread && <View style={styles.activeBorderGlow} />}
            </View>
        </TouchableOpacity>
    );
};

// --- MAIN SCREEN ---

export default function ChatList({ navigation }) {
    const insets = useSafeAreaInsets();
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [toastVisible, setToastVisible] = useState(false);
    const [lastUnreadCount, setLastUnreadCount] = useState(0);

    /* Since this app uses polling to check for new messages, it's important to understand
       the difference between Polling (client requesting data) and WebSockets (server pushing data).
       
       
    */

    const fetchConversations = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await Api.get('/chat/conversations');
            if (res.data && res.data.success) {
                const newData = res.data.data;
                setConversations(newData);

                const totalUnread = newData.reduce((sum, c) => sum + (c.unread_count || 0), 0);
                if (totalUnread > lastUnreadCount && silent) {
                    triggerToast();
                }
                setLastUnreadCount(totalUnread);
            }
        } catch (error) {
            console.error("Chat List Error:", error);
        } finally {
            if (!silent) setLoading(false);
            setRefreshing(false);
        }
    };

    const triggerToast = () => {
        setToastVisible(true);
        setTimeout(() => setToastVisible(false), 4000);
    };

    useFocusEffect(
        useCallback(() => {
            fetchConversations();
            const interval = setInterval(() => fetchConversations(true), 5000);
            return () => clearInterval(interval);
        }, [lastUnreadCount])
    );

    const handleRefresh = () => {
        setRefreshing(true);
        fetchConversations(true);
    };

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            <NotificationToast message="New message received" visible={toastVisible} insets={insets} />

            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.glassIconBtn}>
                    <Feather name="arrow-left" size={24} color={THEME.textDark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Messages</Text>
                <TouchableOpacity
                    style={styles.glassIconBtn}
                    onPress={() => navigation.navigate('ChatUserSelect')}
                >
                    <LinearGradient
                        colors={[THEME.accentStart, THEME.accentEnd]}
                        style={StyleSheet.absoluteFill}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    />
                    <Feather name="edit-3" size={22} color="white" />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={THEME.accentStart} />
                </View>
            ) : conversations.length === 0 ? (
                <View style={styles.center}>
                    <View style={styles.emptyContainer}>
                        <LinearGradient colors={['#e0e7ff', '#f1f5f9']} style={styles.emptyIcon}>
                            <Feather name="message-square" size={40} color={THEME.textLight} />
                        </LinearGradient>
                        <Text style={styles.emptyTitle}>No messages</Text>
                        <Text style={styles.emptySub}>Your inbox is empty. Start a conversation!</Text>
                    </View>
                </View>
            ) : (
                <FlatList
                    data={conversations}
                    renderItem={({ item }) => (
                        <ChatCard
                            item={item}
                            onPress={() => navigation.navigate('ChatDetail', { conversationId: item.id, name: item.participants?.[0]?.name })}
                        />
                    )}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={THEME.accentStart} />
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    blob: { position: 'absolute', borderRadius: 999, transform: [{ scale: 1.2 }] },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 15, zIndex: 10 },
    glassIconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
    headerTitle: { fontSize: 22, fontWeight: '800', color: THEME.textDark, letterSpacing: -0.5 },

    // List
    listContent: { padding: 24, paddingTop: 10 },
    cardWrapper: { marginBottom: 16, shadowColor: THEME.shadow, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 5 },

    // Glass Card
    glassCard: {
        flexDirection: 'row',
        padding: 16,
        backgroundColor: THEME.glass,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: THEME.glassBorder,
        alignItems: 'center',
        overflow: 'hidden',
    },
    glassCardUnread: {
        backgroundColor: THEME.glassUnread,
        borderColor: 'white',
        shadowColor: THEME.shadow,
        shadowOpacity: 0.15,
    },
    activeBorderGlow: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: THEME.accentStart },

    // Avatar
    avatarContainer: { marginRight: 16, position: 'relative' },
    avatar: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontWeight: '700', color: THEME.textMedium },
    onlineDot: { position: 'absolute', bottom: -2, right: -2, width: 14, height: 14, borderRadius: 7, backgroundColor: '#34d399', borderWidth: 2, borderColor: 'white' },

    // Content
    contentContainer: { flex: 1, justifyContent: 'center', gap: 4 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

    name: { fontSize: 16, fontWeight: '700', color: '#334155' },
    nameUnread: { color: THEME.textDark, fontWeight: '800' },

    time: { fontSize: 11, fontWeight: '600', color: '#94a3b8' },
    timeUnread: { color: THEME.accentStart },

    message: { fontSize: 13, color: '#64748b', maxWidth: '85%' },
    messageUnread: { color: THEME.textDark, fontWeight: '600' },

    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    badgeText: { fontSize: 10, fontWeight: '800', color: 'white' },

    // Empty State
    emptyContainer: { alignItems: 'center', padding: 20 },
    emptyIcon: { width: 80, height: 80, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    emptyTitle: { fontSize: 20, fontWeight: '800', color: THEME.textDark },
    emptySub: { fontSize: 14, color: '#94a3b8', marginTop: 8 },

    // Toast
    toastContainer: { position: 'absolute', left: 20, right: 20, zIndex: 100, alignItems: 'center' },
    toastBlur: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 50, overflow: 'hidden', backgroundColor: 'rgba(30, 27, 75, 0.85)' },
    toastIconBubble: { width: 28, height: 28, borderRadius: 14, backgroundColor: THEME.accentStart, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    toastText: { color: 'white', fontWeight: '600', fontSize: 14 },
});