import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";

export default function RootLayout() {
  const router = useRouter();

  return (
    <Stack
      screenOptions={{
        title: "Tasbeeh",
        headerStyle: {
          backgroundColor: "#FFBF00F2",
          
        },
        headerTintColor: "#000",
        headerTitleStyle: {
          fontWeight: "600",
          fontSize: 16,
        },

        headerLeft: () => (
          <Ionicons
            name="arrow-back"
            size={22}
            color="black"
            onPress={() => router.back()}
          />
        ),
      }}
    />
  );
}
