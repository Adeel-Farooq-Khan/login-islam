import { Link } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function Home() {
  return (
    <View style={styles.container}>
      <Link href="/tasbihstart" style={styles.button}>
        Tasbeeh
      </Link>
      <Link href="/quran" style={styles.button}>
        Quran
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  button: {
    marginVertical: 10,
    fontSize: 28,
    fontWeight: "bold",
    color: "#000",
  },
});
