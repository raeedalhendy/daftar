import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import AccountingDashboardScreen from "./AccountingDashboardScreen";
import AccountingJournalScreen from "./AccountingJournalScreen";

import ReportsScreen from "../reports/ReportsScreen";
import AccountingHomeScreen from "../../screens/AccountingHomeScreen";

const Stack = createNativeStackNavigator();

export default function AccountingNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AccountingHome" component={AccountingHomeScreen} />
      <Stack.Screen name="AccountingDashboard" component={AccountingDashboardScreen} />
      <Stack.Screen name="AccountingJournal" component={AccountingJournalScreen} />

      {/* مؤقتاً: لحد ما نعمل تقارير محاسبة خاصة */}
      <Stack.Screen name="ReportsScreen" component={ReportsScreen} />
    </Stack.Navigator>
  );
}
