import React, { useMemo, useState, useCallback } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import ActivateScreen from "../screens/ActivateScreen";
import ModeSelectScreen from "../screens/ModeSelectScreen";

import AccountingHomeScreen from "../screens/AccountingHomeScreen";

import { db } from "../db/database";
import { getAppMode, APP_MODES } from "../utils/appMode.repo";

// ✅ صفحات الموزع الحالية (مؤقتاً)
import CustomersScreen from "../features/customers/CustomersScreen";
import CustomerFormScreen from "../features/customers/CustomerFormScreen";
import CustomerAccountScreen from "../features/customers/CustomerAccountScreen";

import ItemsScreen from "../features/items/ItemsScreen";
import ItemFormScreen from "../features/items/ItemFormScreen";

import InvoicesScreen from "../features/invoices/InvoicesScreen";
import InvoiceCreateScreen from "../features/invoices/InvoiceCreateScreen";
import InvoiceDetailsScreen from "../features/invoices/InvoiceDetailsScreen";

import BarcodeScannerScreen from "../screens/BarcodeScannerScreen";
import StockScreen from "../features/stock/StockScreen";
import ReportsScreen from "../features/reports/ReportsScreen";

// ✅ صفحات دفتر الديون (اللي عملناها سابقاً)
import LedgerCustomerFormScreen from "../features/ledger/LedgerCustomerFormScreen";
import LedgerCustomerAccountScreen from "../features/ledger/LedgerCustomerAccountScreen";
import DistributorHomeScreen from "../screens/HomeGridScreen";
import LedgerTopDebtorsScreen from "../features/ledger/LedgerTopDebtorsScreen";
import LedgerTopDebtorsLockedScreen from "../features/ledger/LedgerTopDebtorsLockedScreen";
import LedgerTodayListScreen from "../features/ledger/LedgerTodayListScreen";
import LedgerHomeScreen from "../screens/LedgerHomeScreen";
import LedgerCustomersScreen from "../features/ledger/LedgerCustomersScreen";
import LedgerAlertsScreen from "../features/ledger/LedgerAlertsScreen";
import LedgerReportsProScreen from "../features/ledger/LedgerReportsProScreen";
import LedgerProLockedScreen from "../features/ledger/LedgerProLockedScreen";
import AccountingDashboardScreen from "../features/accounting/AccountingDashboardScreen";
import AccountingJournalScreen from "../features/accounting/AccountingJournalScreen";
import AccountingReportsScreen from "../features/accounting/AccountingReportsScreen";
import AccountingExpensesScreen from "../features/accounting/AccountingExpensesScreen";
import AccountingOtherIncomeScreen from "../features/accounting/AccountingOtherIncomeScreen";
import AccountingDebtsScreen from "../features/accounting/AccountingDebtsScreen";
import AccountingPartyDetailsScreen from "../features/accounting/AccountingPartyDetailsScreen";
import AccountingPLScreen from "../features/accounting/AccountingPLScreen";
import AccountingExportScreen from "../features/accounting/AccountingExportScreen";
import ProjectsHomeScreen from "../screens/ProjectsHomeScreen";
import ProjectsListScreen from "../features/projects/ProjectsListScreen";
import ProjectDetailsScreen from "../features/projects/ProjectDetailsScreen";
import ProjectFormScreen from "../features/projects/ProjectFormScreen";
import ProjectExpenseFormScreen from "../features/projects/ProjectExpenseFormScreen";
import ProjectPaymentFormScreen from "../features/projects/ProjectPaymentFormScreen";
import ProjectsReportsScreen from "../features/projects/ProjectsReportsScreen";
import ProjectsExportScreen from "../features/projects/ProjectsExportScreen";

const Stack = createNativeStackNavigator();

function isActivated() {
  const row = db.getFirstSync(`SELECT is_activated FROM license WHERE id=1`);
  return row?.is_activated === 1;
}

function initialRouteFromMode(mode) {
  if (mode === APP_MODES.DISTRIBUTOR) return "DistributorHome";
  if (mode === APP_MODES.LEDGER) return "LedgerHome";
  if (mode === APP_MODES.ACCOUNTING) return "AccountingHome";
  if (mode === APP_MODES.PROJECTS) return "ProjectsHome"; // ✅ NEW
  return "ModeSelect";
}

export default function AppNavigator() {
  const [tick, setTick] = useState(0);
  const activated = useMemo(isActivated, [tick]);
  const onRecalc = useCallback(() => setTick((x) => x + 1), []);

  const mode = useMemo(() => getAppMode(), [tick]);
  const initialRouteName = useMemo(() => initialRouteFromMode(mode), [mode]);

  if (!activated) return <ActivateScreen onActivated={onRecalc} />;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={initialRouteName}>
      {/* Mode */}
      <Stack.Screen name="ModeSelect" component={ModeSelectScreen} />

      {/* ✅ Home لكل مود */}
      <Stack.Screen name="DistributorHome" component={DistributorHomeScreen} />
      <Stack.Screen name="LedgerHome" component={LedgerHomeScreen} />
      <Stack.Screen name="AccountingHome" component={AccountingHomeScreen} />

      {/* ✅ صفحات الموزع */}
      <Stack.Screen name="DistributorCustomers" component={CustomersScreen} />
      <Stack.Screen name="DistributorCustomerForm" component={CustomerFormScreen} />
      <Stack.Screen name="DistributorCustomerAccount" component={CustomerAccountScreen} />

      <Stack.Screen name="DistributorItems" component={ItemsScreen} />
      <Stack.Screen name="DistributorItemForm" component={ItemFormScreen} />

      <Stack.Screen name="DistributorInvoices" component={InvoicesScreen} />
      <Stack.Screen name="DistributorInvoiceCreate" component={InvoiceCreateScreen} />
      <Stack.Screen name="DistributorInvoiceDetails" component={InvoiceDetailsScreen} />

      <Stack.Screen name="DistributorBarcodeScanner" component={BarcodeScannerScreen} />
      <Stack.Screen name="DistributorStock" component={StockScreen} />
      <Stack.Screen name="DistributorReports" component={ReportsScreen} />

      {/* ✅ صفحات دفتر الديون */}
      <Stack.Screen name="LedgerCustomers" component={LedgerCustomersScreen} />
      <Stack.Screen name="LedgerCustomerForm" component={LedgerCustomerFormScreen} />
      <Stack.Screen name="LedgerCustomerAccount" component={LedgerCustomerAccountScreen} />
       <Stack.Screen name="LedgerTodayList" component={LedgerTodayListScreen} />
        <Stack.Screen name="LedgerTopDebtors" component={LedgerTopDebtorsScreen} />
        <Stack.Screen name="LedgerTopDebtorsLocked" component={LedgerTopDebtorsLockedScreen} />
        <Stack.Screen name="LedgerAlerts" component={LedgerAlertsScreen} />
        <Stack.Screen name="LedgerReportsPro" component={LedgerReportsProScreen} />
        <Stack.Screen name="LedgerProLocked" component={LedgerProLockedScreen} />
      {/* ✅ صفحات المحاسبة */}
        <Stack.Screen name="AccountingDashboard" component={AccountingDashboardScreen} />
              <Stack.Screen name="AccountingJournal" component={AccountingJournalScreen} />
              <Stack.Screen name="AccountingReports" component={AccountingReportsScreen} />
            <Stack.Screen name="AccountingExpenses" component={AccountingExpensesScreen} />
            <Stack.Screen name="AccountingOtherIncome" component={AccountingOtherIncomeScreen} />
            <Stack.Screen name="AccountingPL" component={AccountingPLScreen} />

                <Stack.Screen name="AccountingDebts" component={AccountingDebtsScreen} />
                <Stack.Screen name="AccountingPartyDetails" component={AccountingPartyDetailsScreen} />
                <Stack.Screen name="AccountingExport" component={AccountingExportScreen} />
            {/* ✅ صفحات المشاريع */}
            <Stack.Screen name="ProjectsHome" component={ProjectsHomeScreen} />
            <Stack.Screen name="ProjectsList" component={ProjectsListScreen} />
            <Stack.Screen name="ProjectDetails" component={ProjectDetailsScreen} />
            <Stack.Screen name="ProjectForm" component={ProjectFormScreen} />
            <Stack.Screen name="ProjectExpenseForm" component={ProjectExpenseFormScreen} />
            <Stack.Screen name="ProjectPaymentForm" component={ProjectPaymentFormScreen} />
            <Stack.Screen name="ProjectsReports" component={ProjectsReportsScreen} />
            <Stack.Screen name="ProjectsExport" component={ProjectsExportScreen} />

      {/* ✅ DevActivate */}
      <Stack.Screen name="DevActivate">
        {(props) => (
          <ActivateScreen
            {...props}
            onActivated={() => {
              onRecalc();
              props.navigation.goBack();
            }}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
