import React from 'react';
import { View, Text, StyleSheet, Button, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const AdminProfileScreen: React.FC = () => {
    const onEdit = () => {
        console.log('Edit profile tapped');
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.card}>
                <Image
                    source={{ uri: 'https://placehold.co/100x100' }}
                    style={styles.avatar}
                />
                <Text style={styles.name}>John Doe</Text>
                <Text style={styles.email}>john.doe@example.com</Text>
                <View style={styles.buttonContainer}>
                    <Button title="Edit Profile" onPress={onEdit} />
                </View>
            </View>
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>About</Text>
                <Text style={styles.sectionText}>
                    This is a dummy profile screen. Replace with real content as needed.
                </Text>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        padding: 16,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 3,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        marginBottom: 12,
    },
    name: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 4,
    },
    email: {
        color: '#666',
        marginBottom: 12,
    },
    buttonContainer: {
        width: '60%',
    },
    section: {
        marginTop: 20,
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 8,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 8,
    },
    sectionText: {
        color: '#444',
    },
});

export default AdminProfileScreen;
