import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function EmpLeaveManagment() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Leave Management</Text>
            <Text>Leave requests and approvals pending.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 10,
    }
});
