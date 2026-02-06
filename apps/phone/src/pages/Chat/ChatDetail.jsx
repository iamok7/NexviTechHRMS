import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, KeyboardAvoidingView, Platform, Dimensions, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useSelector } from 'react-redux';
import Api from '../../api/Api';
import moment from 'moment';

const { width } = Dimensions.get('window');

// --- THEME CONSTANTS ---
const THEME = {
    glass: 'rgba(255, 255, 255, 0.75)',
    glassBorder: 'rgba(255, 255, 255, 0.9)',
    textDark: '#1e1b4b',
    textMedium: '#4338ca',
    accentStart: '#818cf8', // Periwinkle
    accentEnd: '#c084fc',   // Soft Purple
    incomingBg: 'rgba(255, 255, 255, 0.85)',
};

const LiquidBackground = () => (
    <View style={StyleSheet.absoluteFill}>
        <LinearGradient colors={['#eef2ff', '#e0e7ff', '#fae8ff']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        <View style={[styles.blob, { backgroundColor: '#818cf8', top: -100, right: -100, width: 400, height: 400, opacity: 0.15 }]} />
        <View style={[styles.blob, { backgroundColor: '#c084fc', bottom: 100, left: -120, width: 350, height: 350, opacity: 0.15 }]} />
    </View>
);

export default function ChatDetail({ route, navigation }) {
    const { conversationId, name } = route.params;
    const insets = useSafeAreaInsets();
    const user = useSelector(state => state.user.userInfo);

    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const flatListRef = useRef(null);

    useEffect(() => {
        fetchMessages();
        const interval = setInterval(fetchMessages, 3000);
        return () => clearInterval(interval);
    }, [conversationId]);

    const fetchMessages = async () => {
        try {
            const res = await Api.get(`/chat/conversations/${conversationId}/messages`);
            if (res.data && res.data.success) {
                setMessages(res.data.data);
            }
        } catch (error) {
            console.error("Fetch Messages Error:", error);
        }
    };

    const sendMessage = async () => {
        if (!text.trim()) return;

        const content = text.trim();
        setText('');

        setSending(true);
        try {
            await Api.post(`/chat/conversations/${conversationId}/messages`, { content });
            fetchMessages();
        } catch (error) {
            console.error("Send Error:", error);
        } finally {
            setSending(false);
        }
    };

    const renderMessage = ({ item, index }) => {
        const isMe = item.sender_id == user?.id;

        // Check if previous message was from same sender to group bubbles visually
        const isSameSender = index > 0 && messages[index - 1].sender_id === item.sender_id;

        return (
            <View style={[
                styles.messageRow,
                isMe ? styles.myMessageRow : styles.otherMessageRow,
                isSameSender ? { marginTop: 4 } : { marginTop: 16 }
            ]}>
                {!isMe && !isSameSender && (
                    <LinearGradient colors={['#e0e7ff', '#ede9fe']} style={styles.avatar}>
                        <Text style={styles.avatarText}>{name ? name[0] : '?'}</Text>
                    </LinearGradient>
                )}
                {!isMe && isSameSender && <View style={styles.avatarSpacer} />}

                {isMe ? (
                    // My Message (Gradient)
                    <LinearGradient
                        colors={[THEME.accentStart, THEME.accentEnd]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={[styles.bubble, styles.myBubble]}
                    >
                        <Text style={styles.myMsgText}>{item.content}</Text>
                        <Text style={styles.myTimeText}>{moment(item.created_at).format('h:mm A')}</Text>
                    </LinearGradient>
                ) : (
                    // Other Message (Glass)
                    <View style={[styles.bubble, styles.otherBubble]}>
                        <Text style={styles.otherMsgText}>{item.content}</Text>
                        <Text style={styles.otherTimeText}>{moment(item.created_at).format('h:mm A')}</Text>
                    </View>
                )}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <LiquidBackground />
            <StatusBar style="dark" />

            {/* Glass Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <View style={styles.headerGlass} />
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Feather name="arrow-left" size={24} color={THEME.textDark} />
                </TouchableOpacity>
                <View style={styles.headerContent}>
                    <Text style={styles.headerTitle}>{name}</Text>
                    <View style={styles.statusContainer}>
                        <View style={styles.statusDot} />
                        <Text style={styles.headerSub}>Online</Text>
                    </View>
                </View>
                <TouchableOpacity style={styles.backBtn}>
                    <Feather name="video" size={20} color={THEME.textMedium} />
                </TouchableOpacity>
            </View>

            <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessage}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={styles.list}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                showsVerticalScrollIndicator={false}
            />

            {/* Floating Input Area */}
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
            >
                <View style={[styles.inputWrapper, { paddingBottom: insets.bottom + 10 }]}>
                    <View style={styles.inputGlassContainer}>
                        <TextInput
                            style={styles.input}
                            placeholder="Type a message..."
                            placeholderTextColor="#94a3b8"
                            value={text}
                            onChangeText={setText}
                            multiline
                        />
                        <TouchableOpacity
                            style={[styles.sendBtn, !text.trim() && { opacity: 0.5 }]}
                            onPress={sendMessage}
                            disabled={!text.trim() || sending}
                        >
                            <LinearGradient
                                colors={[THEME.accentStart, THEME.accentEnd]}
                                style={StyleSheet.absoluteFill}
                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                            />
                            {sending ?
                                <ActivityIndicator color="white" size="small" /> :
                                <Ionicons name="arrow-up" size={20} color="white" />
                            }
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    blob: { position: 'absolute', borderRadius: 999, transform: [{ scale: 1.2 }] },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 15, zIndex: 10 },
    headerGlass: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.6)', borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.8)' },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.5)' },
    headerContent: { flex: 1, alignItems: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '800', color: THEME.textDark },
    statusContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
    statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#34d399', shadowColor: '#34d399', shadowOpacity: 0.5, shadowRadius: 4 },
    headerSub: { fontSize: 12, color: '#64748b', fontWeight: '500' },

    // List
    list: { padding: 20, paddingBottom: 20 },

    // Message Row
    messageRow: { flexDirection: 'row', alignItems: 'flex-end' },
    myMessageRow: { justifyContent: 'flex-end' },
    otherMessageRow: { justifyContent: 'flex-start' },

    avatar: { width: 32, height: 32, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
    avatarText: { fontSize: 12, fontWeight: '700', color: THEME.textMedium },
    avatarSpacer: { width: 40 }, // 32 + 8 margin

    // Bubbles
    bubble: { maxWidth: '75%', padding: 14, paddingVertical: 10, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },

    myBubble: { borderBottomRightRadius: 4 }, // Sharp corner for me
    myMsgText: { color: 'white', fontSize: 15, lineHeight: 22 },
    myTimeText: { color: 'rgba(255,255,255,0.8)', fontSize: 10, alignSelf: 'flex-end', marginTop: 4 },

    otherBubble: { backgroundColor: THEME.incomingBg, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' }, // Sharp corner for them
    otherMsgText: { color: THEME.textDark, fontSize: 15, lineHeight: 22 },
    otherTimeText: { color: '#94a3b8', fontSize: 10, alignSelf: 'flex-end', marginTop: 4 },

    // Input Area
    inputWrapper: { paddingHorizontal: 16 },
    inputGlassContainer: { flexDirection: 'row', alignItems: 'center', padding: 8, paddingLeft: 16, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.95)', shadowColor: THEME.accentStart, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 },
    input: { flex: 1, fontSize: 15, color: THEME.textDark, maxHeight: 100, paddingVertical: 8 },
    sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginLeft: 10, overflow: 'hidden' },
});