import React, { useMemo, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { View, ActivityIndicator } from "react-native";

import AppNavigator from "./src/navigation/AppNavigator";
import SplashScreen from "./src/screens/SplashScreen";
import { initDb } from "./src/db/database";

initDb();

export default function App() {
  const [fontsLoaded] = useFonts({
    Cairo: require("./assets/fonts/Cairo-Regular.ttf"),
    "Cairo-Bold": require("./assets/fonts/Cairo-Bold.ttf"),
  });

  const [showSplash, setShowSplash] = useState(true);

  // ✅ حط مسار صورة powered by هون
  const brandImage = useMemo(
    () => require("./assets/me2.png"), // غيّر المسار حسب مكانك
    []
  );

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (showSplash) {
    return <SplashScreen onDone={() => setShowSplash(false)} brandImage={brandImage} />;
  }

  return (
    <NavigationContainer>
      <AppNavigator />
    </NavigationContainer>
  );
}
