import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export const SplashScreen = ({ onFinish }) => {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Scale up on enter
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      tension: 40,
      useNativeDriver: true,
    }).start();

    // Finish splash after 1.8 seconds
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        if (onFinish) onFinish();
      });
    }, 1800);

    return () => clearTimeout(timer);
  }, [fadeAnim, scaleAnim, pulseAnim, onFinish]);

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <LinearGradient
        colors={['#2E1065', '#4C1D95', '#6D28D9']}
        style={StyleSheet.absoluteFillObject}
      />

      <Animated.View style={[styles.content, { transform: [{ scale: scaleAnim }] }]}>
        {/* Logo Shield */}
        <Animated.View style={[styles.logoCircle, { transform: [{ scale: pulseAnim }] }]}>
          <LinearGradient
            colors={['#A78BFA', '#8B5CF6', '#7C3AED']}
            style={styles.logoGradient}
          >
            <Ionicons name="wallet" size={44} color="#FFFFFF" />
          </LinearGradient>
        </Animated.View>

        {/* Title */}
        <Text style={styles.appName}>LifeMate AI</Text>

        {/* Tagline */}
        <Text style={styles.tagline}>Manage Money. Build Your Future.</Text>

        {/* College Project Credit Badge */}
        <View style={styles.collegeBadge}>
          <Ionicons name="school-outline" size={14} color="#93C5FD" />
          <Text style={styles.collegeText}>Smart Personal Expense Manager</Text>
        </View>

        {/* Loading Dots Bar */}
        <View style={styles.loaderBar}>
          <View style={styles.loaderDot} />
          <View style={[styles.loaderDot, { opacity: 0.7 }]} />
          <View style={[styles.loaderDot, { opacity: 0.4 }]} />
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 99999,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2E1065',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    marginBottom: 20,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  logoGradient: {
    flex: 1,
    borderRadius: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 15,
    fontWeight: '600',
    color: '#DDD6FE',
    textAlign: 'center',
    marginBottom: 24,
    letterSpacing: 0.2,
  },
  collegeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  collegeText: {
    color: '#F5F3FF',
    fontSize: 12,
    fontWeight: '600',
  },
  loaderBar: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 36,
  },
  loaderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#C4B5FD',
  },
});
