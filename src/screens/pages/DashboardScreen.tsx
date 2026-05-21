import React from 'react';
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';

const DashboardScreen = ({ navigation }: any) => {
  return (
    <SafeAreaView className="flex-1 bg-black px-6 py-10">
      <View className="mb-10">
        <Text className="text-white text-4xl font-bold mb-2">
          Dashboard 📱
        </Text>

        <Text className="text-gray-400 text-base">
          Welcome to BMS Mobile App
        </Text>
      </View>

      <View className="bg-zinc-900 rounded-3xl p-6 mb-5">
        <Text className="text-white text-2xl font-bold mb-2">
          Total Users
        </Text>

        <Text className="text-blue-500 text-5xl font-bold">
          1,245
        </Text>
      </View>

      <View className="bg-zinc-900 rounded-3xl p-6 mb-5">
        <Text className="text-white text-2xl font-bold mb-2">
          Revenue
        </Text>

        <Text className="text-green-500 text-5xl font-bold">
          ₹45K
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => navigation.navigate('Login')}
        className="bg-red-500 rounded-2xl py-4 items-center mt-auto">
        <Text className="text-white text-lg font-bold">
          Logout
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default DashboardScreen;