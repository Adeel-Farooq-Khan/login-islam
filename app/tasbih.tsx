import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { Audio } from "expo-av";
import * as Font from "expo-font";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  Image,
  ImageBackground,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

const { width, height } = Dimensions.get("window");
const TOTAL_BEADS = 11;
const BEAD_SIZE = 80;
const HALF_BEAD = BEAD_SIZE / 2;
const ARC_START_DEG = -8;
const ARC_END_DEG = -170;
const ARC_RADIUS = width * 0.7;
const ARC_CENTER_Y = height * 0.32;
const CENTER_GAP_RATIO = 0.12;
const BEAD_CONTAINER_TOP = 380;

export default function Index() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const maxCount = params.count ? Number(params.count) : 0;
  const arabic = params.arabic ? String(params.arabic) : "";
  const urdu = params.urdu ? String(params.urdu) : "";
  const translation = params.translation ? String(params.translation) : "";
  const isCustom = params.isCustom === "true";

  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [count, setCount] = useState(0);
  const [isSoundOn, setIsSoundOn] = useState(true);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [newMaxCount, setNewMaxCount] = useState("");

  const BEAD = require("../assets/vectors/beads.png");
  const COUNTER_ICON = require("../assets/vectors/Ellipse 17.png");
  const animationRefs = useRef<Animated.CompositeAnimation[]>([]);

  const beadOffsetsRef = useRef(
    Array.from({ length: TOTAL_BEADS }, (_, i) => i)
  );

  const beadPositions = useRef(
    Array.from({ length: TOTAL_BEADS }, (_, i) => new Animated.Value(i))
  ).current;

  const playTickSound = async () => {
    if (!isSoundOn) return;

    try {
      const { sound: audioSound } = await Audio.Sound.createAsync(
        require("../assets/sounds/tick.mp3"),
        { shouldPlay: true, volume: 0.5 }
      );

      audioSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          audioSound.unloadAsync();
        }
      });
    } catch (error) {
      console.log("Error playing sound:", error);
    }
  };

  const animateBeadsFlow = () => {
    animationRefs.current.forEach((anim) => anim.stop());
    animationRefs.current = [];

    beadOffsetsRef.current = beadOffsetsRef.current.map((value) => value + 1);

    const animations = beadPositions.map((animatedValue, index) => {
      const anim = Animated.timing(animatedValue, {
        toValue: beadOffsetsRef.current[index],
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });

      animationRefs.current.push(anim);
      return anim;
    });

    Animated.parallel(animations).start(() => {
      beadOffsetsRef.current.forEach((value, index) => {
        const normalized = value % TOTAL_BEADS;
        beadOffsetsRef.current[index] = normalized;
        beadPositions[index].setValue(normalized);
      });
    });
  };

  const handleIncrement = () => {
    const newCount = count + 1;
    setCount(newCount);
    playTickSound();
    animateBeadsFlow();

    // Check if reached max count
    if (maxCount > 0 && newCount >= maxCount) {
      setShowCompletionModal(true);
    }
  };

  const handleReset = () => {
    Alert.alert(
      "Reset Counter",
      "Are you sure you want to reset the counter to 0?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: () => {
            setCount(0);
            beadOffsetsRef.current.forEach((_, index) => {
              beadOffsetsRef.current[index] = index;
              beadPositions[index].setValue(index);
            });
          },
        },
      ]
    );
  };

  const toggleSound = () => {
    setIsSoundOn(!isSoundOn);
  };

  const handleCompletionYes = () => {
    const newMax = newMaxCount?.trim();
    if (!newMax || isNaN(Number(newMax)) || Number(newMax) <= 0) {
      Alert.alert("Invalid count", "Please enter a valid numeric count.");
      return;
    }

    // Update max count and continue
    router.setParams({ count: newMax });
    setShowCompletionModal(false);
    setNewMaxCount("");
  };

  const handleCompletionNo = () => {
    setShowCompletionModal(false);
    router.back();
  };

  const selectQuickMaxCount = (n: number) => {
    setNewMaxCount(String(n));
  };

  const mapStepToRatio = (step: number) => {
    const clampedStep = Math.max(0, Math.min(step, TOTAL_BEADS));
    const midpoint = TOTAL_BEADS / 2;
    const arcSpan = 0.5 - CENTER_GAP_RATIO / 2;

    if (clampedStep <= midpoint) {
      const progress = clampedStep / midpoint;
      return progress * arcSpan;
    }

    const progress = (clampedStep - midpoint) / (TOTAL_BEADS - midpoint);
    return 0.5 + CENTER_GAP_RATIO / 2 + progress * arcSpan;
  };

  const getBeadPosition = useCallback((step: number) => {
    const ratio = mapStepToRatio(step);
    const angle = ARC_START_DEG + ratio * (ARC_END_DEG - ARC_START_DEG);
    const radian = (angle * Math.PI) / 180;
    const x = width / 2 + ARC_RADIUS * Math.cos(radian);
    const y = ARC_CENTER_Y + ARC_RADIUS * Math.sin(radian);
    return { x, y };
  }, []);

  const pathLookup = useMemo(() => {
    const steps = Array.from({ length: TOTAL_BEADS + 1 }, (_, idx) => idx);
    const positions = steps.map((step) => getBeadPosition(step));
    return {
      inputRange: steps,
      outputRangeX: positions.map((point) => point.x - HALF_BEAD),
      outputRangeY: positions.map(
        (point) => point.y - HALF_BEAD - BEAD_CONTAINER_TOP
      ),
    };
  }, [getBeadPosition]);

  const renderBeads = () => {
    return beadPositions.map((animatedPosition, index) => {
      const translateX = animatedPosition.interpolate({
        inputRange: pathLookup.inputRange,
        outputRange: pathLookup.outputRangeX,
      });

      const translateY = animatedPosition.interpolate({
        inputRange: pathLookup.inputRange,
        outputRange: pathLookup.outputRangeY,
      });

      return (
        <Animated.View
          key={index}
          style={[
            styles.bead,
            {
              transform: [{ translateX }, { translateY }],
            },
          ]}
        >
          <Image source={BEAD} style={styles.beadImage} resizeMode="contain" />
        </Animated.View>
      );
    });
  };

  const swipeStartX = useRef(0);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,

        onPanResponderGrant: (evt) => {
          swipeStartX.current = evt.nativeEvent.pageX;
        },

        onPanResponderRelease: (evt) => {
          const endX = evt.nativeEvent.pageX;
          const diff = endX - swipeStartX.current;

          if (Math.abs(diff) < 20) return;

          if (diff < 0) {
            handleIncrement();
          } else {
            if (count > 0) {
              setCount(count - 1);
              playTickSound();
              animateBeadsFlowReverse();
            }
          }
        },
      }),
    [count, isSoundOn, maxCount]
  );

  const animateBeadsFlowReverse = () => {
    animationRefs.current.forEach((anim) => anim.stop());
    animationRefs.current = [];

    beadOffsetsRef.current = beadOffsetsRef.current.map((value) => value - 1);

    const animations = beadPositions.map((animatedValue, index) => {
      const anim = Animated.timing(animatedValue, {
        toValue: beadOffsetsRef.current[index],
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });

      animationRefs.current.push(anim);
      return anim;
    });

    Animated.parallel(animations).start(() => {
      beadOffsetsRef.current.forEach((value, index) => {
        const normalized = ((value % TOTAL_BEADS) + TOTAL_BEADS) % TOTAL_BEADS;
        beadOffsetsRef.current[index] = normalized;
        beadPositions[index].setValue(normalized);
      });
    });
  };

  useEffect(() => {
    async function loadFonts() {
      await Font.loadAsync({
        AASameerZikranRegular: require("../assets/fonts/AA Sameer Zikran Regular.ttf"),
      });
      setFontsLoaded(true);
    }
    loadFonts();
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={{ flex: 1 }}>
      <ImageBackground
        source={require("@/assets/vectors/bgvector.png")}
        style={styles.bgimage}
      />

      <View style={styles.topSection}>
        <Image
          source={require("@/assets/vectors/top shapes.png")}
          style={styles.topImage}
          resizeMode="contain"
        />
        <Image
          source={require("@/assets/vectors/mosque.png")}
          style={styles.mosque}
        />
      </View>

      <View style={styles.tasbihName}>
        <Text style={styles.tasbihText}>{arabic}</Text>
        {translation ? (
          <Text style={styles.translationText}>&quot;{translation}&quot;</Text>
        ) : null}
      </View>

      <View style={styles.redEllipseWrapper}>
        <Svg width={393} height={411} viewBox="0 0 393 411" fill="none">
          <Circle
            cx="198.5"
            cy="248.5"
            r="247.5"
            stroke="#6C2E1F"
            strokeWidth="2"
          />
        </Svg>
      </View>

      <View style={styles.beadsContainer} {...panResponder.panHandlers}>
        {renderBeads()}
      </View>

      {/* Counter & action buttons in one row */}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleReset}
          activeOpacity={0.7}
        >
          <Ionicons
            name="reload"
            size={32}
            color="#332600"
            style={styles.resetIconImage}
          />
        </TouchableOpacity>

        <View style={styles.counterWrapper}>
          <TouchableOpacity
            style={styles.counterButton}
            onPress={handleIncrement}
            activeOpacity={0.85}
          >
            <Image source={COUNTER_ICON} style={styles.counterImage} />
            <Text style={styles.counterText}>{count}</Text>
          </TouchableOpacity>
          <View style={styles.countInfoContainer}>
            <Text style={styles.countInfoText}>
              {maxCount > 0 ? `${count} / ${maxCount}` : `Count: ${count}`}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={toggleSound}
          activeOpacity={0.7}
        >
          {isSoundOn ? (
            <FontAwesome name="volume-up" size={36} color="#332600" />
          ) : (
            <Ionicons name="volume-mute" size={36} color="#332600" />
          )}
        </TouchableOpacity>
      </View>

      <Image
        source={require("@/assets/vectors/footer image.png")}
        style={styles.footer}
        resizeMode="cover"
      />

      {/* Completion Modal */}
      <Modal transparent visible={showCompletionModal} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Tasbih Completed!</Text>
            <Text style={styles.modalSubtitle}>
              You have completed {maxCount} counts.
            </Text>
            <Text style={styles.modalQuestion}>
              Do you want to increase the limit?
            </Text>

            <TextInput
              placeholder="Enter new count"
              placeholderTextColor="#666"
              keyboardType="numeric"
              value={newMaxCount}
              onChangeText={setNewMaxCount}
              style={styles.input}
            />

            <View style={styles.quickRow}>
              {[33, 100, 200, 500].map((n) => (
                <TouchableOpacity
                  key={n}
                  style={styles.quickButton}
                  onPress={() => selectQuickMaxCount(n)}
                >
                  <Text style={styles.quickText}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={styles.doneButton}
                onPress={handleCompletionYes}
              >
                <Text style={styles.doneText}>Yes, Continue</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCompletionNo}
              >
                <Text style={styles.cancelText}>No, Go Back</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bgimage: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  topSection: {},
  topImage: {
    position: "absolute",
    left: 20,
    width: 390,
    height: 150,
  },
  mosque: {
    width: 320,
    height: 210,
    top: 70,
    left: 50,
    position: "absolute",
  },
  tasbihName: {
    paddingHorizontal: 20,
    marginTop: 60,
    alignItems: "center",
  },

  tasbihText: {
    fontSize: 40,
    fontWeight: "300",
    color: "black",
    textAlign: "center",
    marginTop: 185,
    fontFamily: "AASameerZikranRegular",
    transform: [{ scaleX: 1.35 }],
  },
  translationText: {
    fontSize: 20,
    color: "#555",
    textAlign: "center",
    marginTop: 8,
    fontFamily: "AASameerZikranRegular",
  },
  beadsContainer: {
    width: width,
    height: height * 0.55,
    position: "absolute",
    top: 800,
  },
  bead: {
    position: "absolute",
    width: BEAD_SIZE,
    height: BEAD_SIZE,
  },
  beadImage: {
    width: "100%",
    height: "100%",
  },
  redEllipseWrapper: {
    position: "absolute",
    top: 410,
    width: "100%",
    alignItems: "center",
    zIndex: -1,
  },

  counterWrapper: {
    alignItems: "center",
  },
  counterButton: {
    width: 130,
    height: 130,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  counterImage: {
    width: 150,
    height: 150,
    resizeMode: "contain",
  },
  counterText: {
    position: "absolute",
    fontSize: 70,
    fontWeight: "bold",
    color: "#FFF",
    zIndex: 10,
    // lineHeight: 90
  },
  countInfoContainer: {
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#FFC20D",
  },
  countInfoText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#332600",
  },
  controlsRow: {
    position: "absolute",
    bottom: 150,
    width: width,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 60,
    zIndex: 10,
  },
  iconButton: {
    width: 60,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
  },
  resetIconImage: {
    width: 30,
    height: 30,
  },
  footer: {
    width: width,
    height: 120,
    position: "absolute",
    bottom: 0,
  },
  /* MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  modalBox: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 8,
    textAlign: "center",
  },
  modalSubtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 4,
    textAlign: "center",
  },
  modalQuestion: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
    textAlign: "center",
  },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#E6E6E6",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    textAlign: "center",
    fontSize: 16,
    color: "#000",
  },
  quickRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 6,
    marginBottom: 12,
  },
  quickButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E6E6E6",
    alignItems: "center",
    backgroundColor: "#f9f9f9",
  },
  quickText: {
    fontWeight: "700",
    fontSize: 14,
  },
  modalButtonsRow: {
    marginTop: 8,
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
  doneText: {
    fontWeight: "800",
    fontSize: 15,
  },
  cancelButton: {
    flex: 1,
    marginLeft: 6,
    backgroundColor: "#F1F1F1",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelText: {
    color: "#D22",
    fontWeight: "700",
    fontSize: 15,
  },
});
