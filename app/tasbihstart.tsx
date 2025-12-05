/* eslint-disable @typescript-eslint/no-unused-vars */
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Font from "expo-font";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface TasbihItem {
  id: string;
  urdu: string;
  arabic: string;
  translation?: string;
  defaultCount?: number;
}

interface TasbihListProps {
  type: "my" | "popular";
}

const STORAGE_KEY = "@tasbihs_v1";

export default function Index() {
  const [activeTab, setActiveTab] = useState<"my" | "popular">("my");

  return (
    <View style={styles.container}>
      {/* Top Image */}
      <View style={styles.topSection}>
        <Image
          source={require("@/assets/images/tasbih.jpg")}
          style={styles.topImage}
        />
      </View>
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => setActiveTab("my")}
        >
          <Text
            style={[styles.tabText, activeTab === "my" && styles.activeTabText]}
          >
            My Tasbeeh
          </Text>
          {activeTab === "my" && <View style={styles.underline} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => setActiveTab("popular")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "popular" && styles.activeTabText,
            ]}
          >
            Popular Tasbeeh
          </Text>
          {activeTab === "popular" && <View style={styles.underline} />}
        </TouchableOpacity>
      </View>
      <View style={styles.tabContent}>
        <TasbihList type={activeTab} />
      </View>
    </View>
  );
}
function TasbihList({ type }: TasbihListProps) {
  const router = useRouter();
  const popularData: TasbihItem[] = [
    {
      id: "p1",
      urdu: "حَمْد و ثَنا",
      arabic: "سُبْحَانَ اللّٰهِ",
      translation: "اللہ تمام عیبوں سے پاک ہے۔",
      defaultCount: 33,
    },
    {
      id: "p2",
      urdu: "استغفار",
      arabic: "ٱلْـحَمْدُ لِلّٰهِ",
      translation: "تمام تعریفیں اللہ کے لیے ہیں۔",
      defaultCount: 33,
    },
  ];

  const [items, setItems] = useState<TasbihItem[]>([]);
  const [modalCountVisible, setModalCountVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<TasbihItem | null>(null);
  const [countInput, setCountInput] = useState<string>("");
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [newUrdu, setNewUrdu] = useState("");
  const [newArabic, setNewArabic] = useState("");
  const [newTranslation, setNewTranslation] = useState("");
  const [newCount, setNewCount] = useState<string>("");
  const [actionModalVisible, setActionModalVisible] = useState(false);

  useEffect(() => {
    async function loadFonts() {
      try {
        await Font.loadAsync({
          AlQalamTajNastaleeq: require("../assets/fonts/AlQalam Taj Nastaleeq Regular.ttf"),
        });
      } catch (e) {
      } finally {
        setFontsLoaded(true);
      }
    }
    loadFonts();
    loadStoredTasbih();
  }, []);
  const loadStoredTasbih = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: TasbihItem[] = JSON.parse(raw);
        setItems(parsed);
      } else {
        setItems([]);
      }
    } catch (e) {
      console.error("Failed to load tasbihs", e);
      setItems([]);
    }
  };
  const saveStoredTasbih = async (arr: TasbihItem[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
      setItems(arr);
    } catch (e) {
      console.error("Failed to save tasbihs", e);
    }
  };
  const confirmDelete = (item: TasbihItem) => {
    Alert.alert(
      "Delete Tasbih",
      `Are you sure you want to delete "${item.urdu}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => removeItem(item.id),
        },
      ]
    );
  };
  const openCountModal = (item: TasbihItem) => {
    setSelectedItem(item);
    setCountInput(item.defaultCount ? String(item.defaultCount) : "");
    setModalCountVisible(true);
  };
  const selectQuickCount = (n: number) => {
    setCountInput(String(n));
  };
  const onDoneCount = () => {
    if (!selectedItem) return;
    const count = countInput?.trim();
    if (!count || isNaN(Number(count)) || Number(count) <= 0) {
      Alert.alert("Invalid count", "Please enter a valid numeric count.");
      return;
    }
    router.push({
      pathname: "/tasbih",
      params: {
        id: selectedItem.id,
        count,
        arabic: selectedItem.arabic,
        urdu: selectedItem.urdu,
        translation: selectedItem.translation ?? "",
        isCustom: selectedItem.id.startsWith("u_") ? "true" : "false",
      },
    });
    setModalCountVisible(false);
  };
  const onCancelCount = () => {
    setModalCountVisible(false);
    setSelectedItem(null);
    setCountInput("");
  };
  const openCreateModal = () => {
    setNewUrdu("");
    setNewArabic("");
    setNewTranslation("");
    setNewCount("");
    setCreateModalVisible(true);
  };

  const onSelectQuickNewCount = (n: number) => {
    setNewCount(String(n));
  };

  const createNewTasbih = async () => {
    if (!newUrdu.trim() || !newArabic.trim()) {
      Alert.alert("Missing fields", "Please enter Zikr Title  and Zikr.");
      return;
    }

    const newItem: TasbihItem = {
      id: "u_" + Date.now().toString(),
      urdu: newUrdu.trim(),
      arabic: newArabic.trim(),
      translation: newTranslation.trim() || undefined,
      defaultCount: newCount ? Number(newCount) : undefined,
    };

    const updated = [newItem, ...items];
    await saveStoredTasbih(updated);

    // navigate to tasbih page with count if provided
    router.push({
      pathname: "/tasbih",
      params: {
        id: newItem.id,
        arabic: newItem.arabic,
        urdu: newItem.urdu,
        translation: newItem.translation ?? "",
        count: newItem.defaultCount ? String(newItem.defaultCount) : "0",
        isCustom: "true",
      },
    });

    setCreateModalVisible(false);
  };

  // handle remove if needed (bonus)
  const removeItem = async (id: string) => {
    const filtered = items.filter((i) => i.id !== id);
    await saveStoredTasbih(filtered);
  };
  const listToRender = type === "my" ? items : popularData;

  if (!fontsLoaded) {
  }

  return (
    <>
      {type === "my" && items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>No tasbeeh available.</Text>
          <Text style={styles.emptySubtitle}>
            Create a new one to get started.
          </Text>

          <View style={styles.emptyActions}>
            <TouchableOpacity
              style={styles.createButton}
              onPress={openCreateModal}
            >
              <Text style={styles.createButtonText}>Create New Tasbih</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <FlatList
          data={listToRender}
          keyExtractor={(item) => item.id}
          renderItem={({ item }: { item: TasbihItem }) => (
            <View style={styles.cardWrap}>
              <TouchableOpacity
                onPress={() => openCountModal(item)}
                style={styles.cardTouchable}
              >
                <View style={styles.card}>
                  <Image
                    source={require("@/assets/images/mask.png")}
                    style={styles.cardTopShapes}
                    resizeMode="contain"
                  />

                  <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }} />
                    <Text style={styles.urduText}>{item.urdu}</Text>
                  </View>

                  <Text style={styles.arabicText}>{item.arabic}</Text>

                  {item.translation ? (
                    <Text style={styles.translationText}>
                      &quot;{item.translation}&quot;
                    </Text>
                  ) : null}

                  <Image
                    source={require("@/assets/images/mask2.png")}
                    style={styles.cardBottomShapes}
                    resizeMode="contain"
                  />
                </View>
              </TouchableOpacity>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        />
      )}
      {type === "my" && (
        <TouchableOpacity
          onPress={openCreateModal}
          style={{
            position: "absolute",
            bottom: 25,
            right: 25,
            backgroundColor: "#FFC20D",
            padding: 16,
            borderRadius: 50,
            elevation: 5,
          }}
        >
          <Ionicons name="add" size={28} color="#000" />
        </TouchableOpacity>
      )}
      {/* ZIKR COUNT Modal  */}
      <Modal transparent visible={modalCountVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {selectedItem &&
              type === "my" &&
              selectedItem.id.startsWith("u_") && (
                <TouchableOpacity
                  style={styles.deleteInsideModal}
                  onPress={() => {
                    confirmDelete(selectedItem);
                    setModalCountVisible(false);
                    setSelectedItem(null);
                  }}
                >
                  <Ionicons name="trash-outline" size={26} color="red" />
                </TouchableOpacity>
              )}

            <Text style={styles.modalTitle}>Zikr Count</Text>

            <TextInput
              placeholder="Enter count"
              placeholderTextColor="#666"
              keyboardType="numeric"
              value={countInput}
              onChangeText={setCountInput}
              style={styles.input}
            />

            <View style={styles.quickRow}>
              {[33, 100, 200, 500].map((n) => (
                <TouchableOpacity
                  key={n}
                  style={styles.quickButton}
                  onPress={() => selectQuickCount(n)}
                >
                  <Text style={styles.quickText}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity style={styles.doneButton} onPress={onDoneCount}>
                <Text style={styles.doneText}>Done</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onCancelCount}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {/* CREATE TASBIH Modal */};
      <Modal transparent visible={createModalVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
          >
            <ScrollView
              contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
            >
              <View style={styles.modalBoxLarge}>
                <Text style={styles.modalTitle}>Create New Tasbih</Text>

                <TextInput
                  placeholder="Zikr Title  *"
                  placeholderTextColor="#666"
                  value={newUrdu}
                  onChangeText={setNewUrdu}
                  style={styles.input}
                />

                <TextInput
                  placeholder="Zikr  *"
                  placeholderTextColor="#666"
                  value={newArabic}
                  onChangeText={setNewArabic}
                  style={styles.input}
                />

                <TextInput
                  placeholder="Translation (optional)"
                  placeholderTextColor="#666"
                  value={newTranslation}
                  onChangeText={setNewTranslation}
                  style={styles.input}
                />

                <TextInput
                  placeholder="Count "
                  placeholderTextColor="#666"
                  keyboardType="numeric"
                  value={newCount}
                  onChangeText={setNewCount}
                  style={styles.input}
                />

                <View style={[styles.quickRow, { marginBottom: 8 }]}>
                  {[33, 100, 200, 500].map((n) => (
                    <TouchableOpacity
                      key={"new" + n}
                      style={styles.quickButton}
                      onPress={() => onSelectQuickNewCount(n)}
                    >
                      <Text style={styles.quickText}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.modalButtonsRow}>
                  <TouchableOpacity
                    style={styles.doneButton}
                    onPress={createNewTasbih}
                  >
                    <Text style={styles.doneText}>Done</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setCreateModalVisible(false)}
                  >
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  deleteInsideModal: {
    position: "absolute",
    top: 10,
    right: 10,
    padding: 8,
    backgroundColor: "#fff",
    borderRadius: 50,
    elevation: 5,
    zIndex: 999,
  },
  container: { flex: 1, backgroundColor: "#fff" },
  topSection: { width: "100%", alignItems: "center" },
  topImage: { width: "100%", height: 250, resizeMode: "cover" },
  tabsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#FFC20D",
    paddingVertical: 10,
  },

  // tabButton: {
  //   paddingVertical: 4,
  //   paddingHorizontal: 20,
  //   alignItems: "center",
  // },

  tabText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
  },

  activeTabText: {
    color: "#fff",
  },

  tabButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: "center",
    position: "relative",
  },

  underline: {
    position: "absolute",
    bottom: -10,
    height: 4,
    width: "45%",
    backgroundColor: "#332600",
    borderRadius: 2,
  },

  tabContent: { padding: 15, flex: 1 },

  /* Empty state */
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: { fontSize: 22, fontWeight: "700", marginBottom: 8 },
  emptySubtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 18,
    textAlign: "center",
  },
  emptyActions: { flexDirection: "row" },
  createButton: {
    backgroundColor: "#FFC20D",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  createButtonText: { fontWeight: "700", color: "#000" },
  cardWrap: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 6,
    width: "100%",
  },
  cardTouchable: {
    width: "100%",
  },

  card: {
    backgroundColor: "#FBF6EE",
    borderRadius: 14,
    padding: 24,
    marginBottom: 6,
    alignSelf: "stretch",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },

  deleteIcon: {
    padding: 4,
    marginLeft: 8,
  },

  urduText: {
    fontSize: 24,
    fontWeight: "800",
    color: "#4b2e05",
    textAlign: "right",
    fontFamily: "AlQalamTajNastaleeq",
    // flex: 1,
  },

  arabicText: {
    fontSize: 36,
    color: "#000",
    textAlign: "right",
    fontFamily: "AlQalamTajNastaleeq",
  },

  translationText: {
    fontSize: 24,
    color: "#555",
    textAlign: "right",
    fontFamily: "AlQalamTajNastaleeq",
  },
  cardTopShapes: {
    position: "absolute",
    top: 2,
    left: 190,
    width: "100%",
    height: 55,
  },

  cardBottomShapes: {
    position: "absolute",
    bottom: 0,
    right: 190,
    width: "100%",
    height: 55,
  },

  /* MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },

  modalBox: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
  },

  modalBoxLarge: {
    width: "100%",
    maxWidth: 460,
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
  },

  modalTitle: { fontSize: 20, fontWeight: "800", marginBottom: 12 },

  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#E6E6E6",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    textAlign: "center",
    color: "#000",
  },

  quickRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 6,
  },
  quickButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E6E6E6",
    alignItems: "center",
  },
  quickText: { fontWeight: "700" },

  modalButtonsRow: {
    marginTop: 12,
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
  },

  doneButton: {
    flex: 1,
    marginRight: 6,
    backgroundColor: "#FFC20D",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  doneText: { fontWeight: "800" },

  cancelButton: {
    flex: 1,
    marginLeft: 6,
    backgroundColor: "#F1F1F1",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelText: { color: "#D22", fontWeight: "700" },
});
