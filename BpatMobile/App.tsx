import React, { useEffect, useState } from 'react';
import { SafeAreaView, Text, FlatList, StyleSheet } from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidCategory,
} from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import echo from './echo';

interface TestEventData {
  message: string;
}

export default function App() {
  const [messages, setMessages] = useState<string[]>([]);

  // Display notification using Notifee
  async function displayNotification(message: string) {
    const channelId = await notifee.createChannel({
      id: 'messages',
      name: 'Messages',
      importance: AndroidImportance.HIGH, // Heads-up popup
    });

    await notifee.displayNotification({
      title: 'Justin Rhyss',
      body: message,
      android: {
        channelId,
        category: AndroidCategory.MESSAGE,
        importance: AndroidImportance.HIGH,
        showTimestamp: true,
        pressAction: { id: 'default' },
      },
    });
  }

  useEffect(() => {
    // 1️⃣ WebSocket (Reverb) - Foreground notifications
    const channel = echo
      .channel('test-channel')
      .listen('.test-event', (event: TestEventData) => {
        console.log('Received via WebSocket:', event);
        setMessages(prev => [...prev, event.message]);
        displayNotification(event.message);
      });

    // 2️⃣ Firebase Messaging - Foreground (Push notification)
    const unsubscribeForeground = messaging().onMessage(async remoteMessage => {
      console.log('FCM (Foreground):', remoteMessage);
      if (remoteMessage.notification?.body) {
        displayNotification(remoteMessage.notification.body);
      }
    });

    // 3️⃣ Request notification permissions & get token
    messaging().requestPermission();
    messaging()
      .getToken()
      .then(token => {
        console.log('FCM Token:', token);
        // Send token to Laravel backend for push notifications
      });

    return () => {
      channel.stopListening('.test-event');
      unsubscribeForeground();
    };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Reverb WebSocket Messages</Text>
      <FlatList
        data={messages}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item }) => <Text style={styles.message}>{item}</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  message: {
    fontSize: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    padding: 5,
  },
});
