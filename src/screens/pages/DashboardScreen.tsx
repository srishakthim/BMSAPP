import React from 'react';
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

const DashboardScreen = () => {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* HEADER */}
        <View style={styles.header}>
          <Icon name="menu" size={24} color="#111" />

          <View style={styles.headerRight}>
            <View style={styles.batteryIcon}>
              <Text style={{fontSize: 12}}>🔋</Text>
            </View>

            <Icon name="search" size={22} color="#111" />

            <View style={styles.profile}>
              <Text style={styles.profileText}>AU</Text>
            </View>
          </View>
        </View>

        {/* TITLE */}
        <View style={styles.titleBox}>
          <Text style={styles.title}>Dashboard Overview</Text>
          <Text style={styles.subTitle}>Real-time overview of all systems</Text>
        </View>

        {/* FILTER */}
        <View style={styles.filterBox}>
          <Text style={styles.filterText}>All Devices</Text>
        </View>

        {/* TOP CARDS */}
        <View style={styles.cardRow}>

          {/* AVG SOC */}
          <View style={[styles.card, {borderTopColor: '#00E5FF'}]}>
            <Text style={styles.cardTitle}>AVG SOC</Text>
            <Text style={styles.bigValue}>76%</Text>
            <Text style={styles.smallGreen}>↑ 6% inc.</Text>
          </View>

          {/* CAPACITY */}
          <View style={[styles.card, {borderTopColor: '#2F6BFF'}]}>
            <Text style={styles.cardTitle}>CAPACITY</Text>
            <Text style={styles.bigValue}>2.45 MWh</Text>
            <Text style={styles.smallGreen}>↑ +120 kWh</Text>
          </View>
        </View>

        <View style={styles.cardRow}>

          {/* ALERTS */}
          <View style={[styles.card, {borderTopColor: '#FF4D4D'}]}>
            <Text style={styles.cardTitle}>ALERTS</Text>
            <Text style={styles.bigValue}>8</Text>
            <Text style={styles.smallRed}>3 Crit • 5 Warn</Text>
          </View>

          {/* DEVICES */}
          <View style={[styles.card, {borderTopColor: '#FF9F1A'}]}>
            <Text style={styles.cardTitle}>DEVICES</Text>
            <Text style={styles.bigValue}>52</Text>
            <Text style={styles.smallGreen}>38 Online</Text>
          </View>
        </View>

        {/* SOC DISTRIBUTION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SOC Distribution</Text>

          <View style={styles.circleBox}>
            <Text style={{fontSize: 22, fontWeight: '700'}}>52</Text>
            <Text style={{color: '#777'}}>TOTAL</Text>
          </View>

          <View style={styles.legend}>
            <Text style={styles.legendText}>0 - 20%   4 (8%)</Text>
            <Text style={styles.legendText}>20 - 40%  8 (15%)</Text>
            <Text style={styles.legendText}>40 - 60%  12 (23%)</Text>
            <Text style={styles.legendText}>60 - 80%  16 (31%)</Text>
            <Text style={styles.legendText}>80 - 100% 12 (23%)</Text>
          </View>
        </View>

        {/* SOC TREND */}
        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>SOC Trend</Text>
            <Text style={styles.tag}>24 Hours</Text>
          </View>

          <View style={styles.chartFake}>
            <Text style={{color: '#00C853'}}>📈 Line Chart</Text>
          </View>
        </View>

        {/* DEVICE STATUS */}
        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Device Status</Text>
            <Text style={styles.link}>VIEW ALL →</Text>
          </View>

          {/* DEVICE 1 */}
          <View style={styles.deviceCard}>
            <Text style={styles.deviceTitle}>EV Battery Pack 01</Text>
            <Text style={styles.online}>● ONLINE</Text>

            <Text>SOC: 85%     VOLTAGE: 48.2V</Text>
            <Text>CURRENT: -12.4A   TEMP: 28.5°C</Text>
          </View>

          {/* DEVICE 2 */}
          <View style={styles.deviceCard}>
            <Text style={styles.deviceTitle}>Industrial Pack 04</Text>
            <Text style={styles.warning}>● WARNING</Text>

            <Text>SOC: 45%     VOLTAGE: 47.1V</Text>
            <Text>CURRENT: 15.6A   TEMP: 35.8°C</Text>
          </View>
        </View>

        {/* FLEET */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fleet Summary</Text>

          <View style={styles.summaryBox}>
            <Text>Total Devices: 52</Text>
            <Text>Online Devices: 38</Text>
            <Text>Total Alerts: 8</Text>

            <Text style={{color: 'green', marginTop: 10}}>
              ● System Status: All Operational
            </Text>
          </View>
        </View>

        {/* ALERTS */}
        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
            <Text style={styles.link}>VIEW ALL</Text>
          </View>

          <Text>High Temperature - Industrial Pack 04</Text>
          <Text>Low Battery - Drone Battery 05</Text>
          <Text>Cell Imbalance - EV Battery Pack 01</Text>
          <Text>Connection Lost - Solar Storage 02</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

export default DashboardScreen;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F6F7FB'},

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },

  headerRight: {flexDirection: 'row', gap: 12, alignItems: 'center'},

  batteryIcon: {
    backgroundColor: '#E6F7FF',
    padding: 6,
    borderRadius: 8,
  },

  profile: {
    backgroundColor: '#2F6BFF',
    padding: 8,
    borderRadius: 6,
  },

  profileText: {color: '#fff', fontWeight: '700'},

  titleBox: {paddingHorizontal: 16, marginTop: 10},

  title: {fontSize: 22, fontWeight: '800', color: '#111'},

  subTitle: {color: '#777', marginTop: 4},

  filterBox: {
    alignSelf: 'center',
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 10,
    marginVertical: 10,
    width: 140,
    alignItems: 'center',
  },

  filterText: {fontWeight: '600'},

  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 10,
  },

  card: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 14,
    borderTopWidth: 4,
  },

  cardTitle: {fontSize: 12, color: '#888'},

  bigValue: {fontSize: 22, fontWeight: '800', marginTop: 8},

  smallGreen: {color: 'green', marginTop: 4},

  smallRed: {color: 'red', marginTop: 4},

  section: {
    marginTop: 20,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 14,
  },

  sectionTitle: {fontSize: 16, fontWeight: '700'},

  circleBox: {
    alignItems: 'center',
    marginVertical: 20,
  },

  legend: {marginTop: 10},

  legendText: {fontSize: 12, marginVertical: 2},

  rowBetween: {flexDirection: 'row', justifyContent: 'space-between'},

  tag: {
    backgroundColor: '#E6F0FF',
    padding: 6,
    borderRadius: 6,
  },

  chartFake: {
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
  },

  deviceCard: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F9FAFF',
  },

  deviceTitle: {fontWeight: '700'},

  online: {color: 'green'},

  warning: {color: 'orange'},

  link: {color: '#2F6BFF'},

  summaryBox: {marginTop: 10},
});