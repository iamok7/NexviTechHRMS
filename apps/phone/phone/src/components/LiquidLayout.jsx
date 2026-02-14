import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export default function LiquidLayout({ children }) {
    return (
        <View style={styles.container}>
            {/* Background Blobs */}
            <View style={StyleSheet.absoluteFill}>
                {/* Top Left Blob - Indigo */}
                <View style={[
                    styles.blob,
                    {
                        backgroundColor: 'rgba(199, 210, 254, 0.4)', // indigo-200, 0.4
                        top: -height * 0.15,
                        left: -width * 0.25,
                        width: width * 1.4,
                        height: width * 1.4
                    }
                ]} />

                {/* Middle Right Blob - Violet */}
                <View style={[
                    styles.blob,
                    {
                        backgroundColor: 'rgba(221, 214, 254, 0.3)', // violet-200
                        top: height * 0.3,
                        right: -width * 0.3,
                        width: width * 0.8,
                        height: width * 0.8,
                    }
                ]} />

                {/* Bottom Left Blob - Purple */}
                <View style={[
                    styles.blob,
                    {
                        backgroundColor: 'rgba(233, 213, 255, 0.4)', // purple-200, 0.4
                        bottom: -height * 0.1,
                        left: -width * 0.2,
                        width: width,
                        height: width
                    }
                ]} />
            </View>

            {/* Content */}
            <View style={styles.content}>
                {children}
            </View>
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
    },
    content: {
        flex: 1,
    }
});
