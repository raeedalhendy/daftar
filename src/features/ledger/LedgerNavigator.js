import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import LedgerHomeScreen from "./LedgerHomeScreennooo";
import LedgerCustomerFormScreen from "./LedgerCustomerFormScreen";
import LedgerCustomerAccountScreen from "./LedgerCustomerAccountScreen";

const Stack = createNativeStackNavigator();

export default function LedgerNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="LedgerHome" component={LedgerHomeScreen} />
      <Stack.Screen name="LedgerCustomerForm" component={LedgerCustomerFormScreen} />
      <Stack.Screen name="LedgerCustomerAccount" component={LedgerCustomerAccountScreen} />
      
    </Stack.Navigator>
  );
}
