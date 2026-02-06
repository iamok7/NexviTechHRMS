import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Api from '../../api/Api';

export default function FaceAttendanceCamera({ route, navigation }) {
    const { employee } = route.params || {};
    const insets = useSafeAreaInsets();
    const [permission, requestPermission] = useCameraPermissions();
    const cameraRef = useRef(null);
    const [photo, setPhoto] = useState(null); // Captured photo URI
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1); // 1: Camera, 2: Preview

    if (!permission) {
        // Camera permissions are still loading.
        return <View style={styles.center} />;
    }

    if (!permission.granted) {
        return (
            <View style={styles.center}>
                <Text style={{ textAlign: 'center', marginBottom: 20 }}>We need your permission to show the camera</Text>
                <TouchableOpacity onPress={requestPermission} style={styles.permBtn}>
                    <Text style={{ color: 'white', fontWeight: 'bold' }}>Grant Permission</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const takePicture = async () => {
        if (cameraRef.current) {
            try {
                const photoData = await cameraRef.current.takePictureAsync({
                    quality: 0.4, // Lower quality = smaller file = faster upload
                    skipProcessing: true,
                    exif: false // Don't include EXIF data
                });
                setPhoto(photoData.uri);
                setStep(2);
            } catch (error) {
                Alert.alert("Error", "Failed to capture photo");
            }
        }
    };

    const retake = () => {
        setPhoto(null);
        setStep(1);
    };

    const submitAttendance = async () => {
        if (!photo || !employee) return;

        setLoading(true);
        console.log("[DEBUG] Submitting attendance for employee:", employee.id, "Company:", employee.company_id);

        try {
            // Create Form Data
            const formData = new FormData();
            formData.append("image", {
                uri: photo,
                name: 'attendance.jpg',
                type: 'image/jpeg'
            });
            formData.append("employee_id", employee.id);
            formData.append("company_id", employee.company_id || 1); // Fallback
            formData.append("latitude", "0.0");
            formData.append("longitude", "0.0");

            const res = await Api.post('/attendance/face/punch', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                transformRequest: (data, headers) => {
                    return data;
                }
            });

            // DEBUG: Log the entire response
            console.log("[DEBUG] Full API Response:", JSON.stringify(res.data, null, 2));
            console.log("[DEBUG] Response success:", res.data?.success);
            console.log("[DEBUG] Response verified:", res.data?.verified);
            console.log("[DEBUG] Response result_code:", res.data?.result_code);

            if (res.data && res.data.success) {
                // FIXED: Explicitly check for verified !== true (handles false and undefined)
                if (res.data.verified !== true) {
                    const title = res.data.result_code === 'NO_FACE_DETECTED' ? "Face Not Detected" : "Face Mismatch";
                    const message = res.data.error || "Verification failed. Please try again.";
                    console.log("[DEBUG] Face verification FAILED - showing error dialog");

                    Alert.alert(title, message, [
                        { text: "Try Again", onPress: () => retake() }
                    ]);
                } else {
                    console.log("[DEBUG] Face verification PASSED - showing success dialog");
                    Alert.alert("Success", "Attendance Marked Verified!", [
                        { text: "OK", onPress: () => navigation.navigate('Dashboard') }
                    ]);
                }
            } else {
                console.log("[DEBUG] API returned success=false");
                Alert.alert("Verification Error", res.data?.error?.message || res.data?.error || "Something went wrong.");
            }
        } catch (error) {
            console.error("[DEBUG] Punch Error:", error);
            const errorMsg = error.response?.data?.error?.message || error.message || "Failed to connect to server.";
            Alert.alert("System Error", errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* Header Overlay */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Feather name="x" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.title}>
                    {step === 1 ? `Verify ${employee?.first_name}` : 'Confirm Photo'}
                </Text>
            </View>

            {step === 1 ? (
                <View style={{ flex: 1 }}>
                    <CameraView
                        style={styles.camera}
                        facing="front"
                        ref={cameraRef}
                    />
                    {/* Overlay Frame (moved outside CameraView to fix warning/crash) */}
                    <View style={[styles.overlay, { position: 'absolute', inset: 0 }]}>
                        <View style={styles.faceFrame} />
                        <Text style={styles.hint}>Align face within frame</Text>
                    </View>

                    {/* Controls */}
                    <View style={styles.controls}>
                        <TouchableOpacity style={styles.captureBtn} onPress={takePicture}>
                            <View style={styles.innerCircle} />
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
                <View style={{ flex: 1, backgroundColor: 'black' }}>
                    <Image source={{ uri: photo }} style={styles.preview} resizeMode="cover" />

                    <View style={styles.previewControls}>
                        <TouchableOpacity onPress={retake} style={styles.secondaryBtn}>
                            <Text style={{ color: 'white' }}>Retake</Text>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={submitAttendance} style={styles.primaryBtn} disabled={loading}>
                            {loading ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontWeight: 'bold' }}>Verify & Mark</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'black' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
    backBtn: { padding: 8, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20 },
    title: { color: 'white', fontSize: 18, fontWeight: '700', marginLeft: 15 },
    permBtn: { backgroundColor: '#4f46e5', padding: 12, borderRadius: 8 },
    camera: { flex: 1 },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
    faceFrame: { width: 280, height: 350, borderWidth: 2, borderColor: 'white', borderRadius: 40, backgroundColor: 'transparent' },
    hint: { color: 'white', marginTop: 20, fontSize: 16, fontWeight: '500' },
    controls: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 150, backgroundColor: 'black', justifyContent: 'center', alignItems: 'center' },
    captureBtn: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: 'white', alignItems: 'center', justifyContent: 'center' },
    innerCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'white' },
    preview: { flex: 1 },
    previewControls: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', padding: 30, justifyContent: 'space-between', backgroundColor: 'rgba(0,0,0,0.6)' },
    secondaryBtn: { paddingVertical: 15, paddingHorizontal: 30 },
    primaryBtn: { backgroundColor: '#4f46e5', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 30 }
});
