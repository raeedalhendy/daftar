import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

// ✅ استخدم صفحاتك الحالية للموزع (مؤقتاً)
import CustomersScreen from "../customers/CustomersScreen";
import CustomerFormScreen from "../customers/CustomerFormScreen";
import CustomerAccountScreen from "../customers/CustomerAccountScreen";

import ItemsScreen from "../items/ItemsScreen";
import ItemFormScreen from "../items/ItemFormScreen";

import InvoicesScreen from "../invoices/InvoicesScreen";
import InvoiceCreateScreen from "../invoices/InvoiceCreateScreen";
import InvoiceDetailsScreen from "../invoices/InvoiceDetailsScreen";

import BarcodeScannerScreen from "../../screens/BarcodeScannerScreen";
import StockScreen from "../stock/StockScreen";
import ReportsScreen from "../reports/ReportsScreen";

const Stack = createNativeStackNavigator();

export default function DistributorNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Dashboard داخل وضع الموزع */}
      <Stack.Screen name="DistributorHome" component={InvoicesScreen} />
      {/* ✅ لاحقاً منعمل DistributorHomeScreen خاص بالموزع */}
      
      {/* Customers */}
      <Stack.Screen name="CustomersList" component={CustomersScreen} />
      <Stack.Screen name="CustomerForm" component={CustomerFormScreen} />
      <Stack.Screen name="CustomerAccount" component={CustomerAccountScreen} />

      {/* Items */}
      <Stack.Screen name="ItemsList" component={ItemsScreen} />
      <Stack.Screen name="ItemForm" component={ItemFormScreen} />

      {/* Invoices */}
      <Stack.Screen name="InvoicesList" component={InvoicesScreen} />
      <Stack.Screen name="InvoiceCreate" component={InvoiceCreateScreen} />
      <Stack.Screen name="InvoiceDetails" component={InvoiceDetailsScreen} />

      {/* Extras */}
      <Stack.Screen name="BarcodeScanner" component={BarcodeScannerScreen} />
      <Stack.Screen name="StockScreen" component={StockScreen} />
      <Stack.Screen name="ReportsScreen" component={ReportsScreen} />
    </Stack.Navigator>
  );
}
