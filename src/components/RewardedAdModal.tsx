import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  StyleSheet, 
  TouchableOpacity, 
  Animated, 
  Vibration 
} from 'react-native';
import { Sparkles, Play, ShieldAlert, CheckCircle2 } from 'lucide-react-native';
import { audio } from '../utils/AudioEngine';

interface RewardedAdModalProps {
  onComplete: () => void;
  onCancel: () => void;
}

export default function RewardedAdModal({ onComplete, onCancel }: RewardedAdModalProps) {
  const [timeLeft, setTimeLeft] = useState(5);
  const [rewardReady, setRewardReady] = useState(false);

  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    audio.playTap();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 5000,
      useNativeDriver: false,
    }).start();

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setRewardReady(true);
          audio.playCheer();
          try {
            Vibration.vibrate([0, 50, 50, 50]);
          } catch (e) {}
          return 0;
        }
        audio.playTap();
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleClaim = () => {
    audio.playTap();
    onComplete();
  };

  const widthInterpolation = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Modal visible={true} transparent={true} animationType="slide">
      <View style={styles.overlay}>
        {/* DRS Title Bar */}
        <View style={styles.titleBar}>
          <View style={styles.badgeContainer}>
            <Text style={styles.badgeText}>🏏 DRS SYSTEM</Text>
          </View>
          <Text style={styles.subtitleText}>Hawk-Eye Telemetry Calibration</Text>
        </View>

        {/* Video Canvas Sandbox (Hawk-Eye Screen) */}
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.appIconWrapper}>
              <View style={styles.appIcon}>
                <Sparkles size={16} color="#000" />
              </View>
              <View>
                <Text style={styles.appTitle}>DECISION REVIEW ACTIVE</Text>
                <Text style={styles.appMeta}>Simulating Ball Trajectory...</Text>
              </View>
            </View>

            <View style={styles.counter}>
              {rewardReady ? (
                <Text style={styles.unlockedText}>READY!</Text>
              ) : (
                <Text style={styles.counterText}>DRS Spin: {timeLeft}s</Text>
              )}
            </View>
          </View>

          {/* Hawk-Eye Simulation Screen */}
          <View style={styles.content}>
            <View style={styles.stadiumGlowScreen}>
              <Text style={styles.emoji}>🥎</Text>
              <Text style={styles.headline}>
                HAWK-EYE TRAJECTORY SIMULATION: CHALLENGING THE UMPIRE'S DECISION
              </Text>
            </View>
            
            <View style={styles.progressBarWrapper}>
              <Animated.View style={[styles.progressBar, { width: widthInterpolation }]} />
            </View>
          </View>

          {/* DRS Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>CRICKHAND ARENA DRS SPONSOR</Text>
            <View style={styles.drsStatusBadge}>
              <CheckCircle2 size={10} color="#FFC857" />
              <Text style={styles.ctaButtonText}>STADIUM CONNECT</Text>
            </View>
          </View>
        </View>

        {/* Claim Buttons */}
        <View style={styles.actionButtons}>
          {rewardReady ? (
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={handleClaim}
              style={styles.claimBtn}
            >
              <Play size={16} color="#000" style={{ marginRight: 6 }} />
              <Text style={styles.claimBtnText}>CHALLENGE MATCH WICKET</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.disabledBtn}>
              <Text style={styles.disabledBtnText}>
                WATCH SPONSOR REVIEW TO CHALLENGE ({timeLeft}s)
              </Text>
            </View>
          )}

          <TouchableOpacity 
            activeOpacity={0.8}
            onPress={() => {
              audio.playTap();
              onCancel();
            }}
            style={styles.cancelBtn}
          >
            <ShieldAlert size={14} color="#FF3B5C" style={{ marginRight: 6 }} />
            <Text style={styles.cancelBtnText}>ACCEPT OUT / CONCEDE MATCH</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.complianceText}>
          🛡️ DRS 1.4 COMPLIANT. RESET RETRY MATRIX ON REWARD COMPLETION.
        </Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#06080F',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  titleBar: {
    width: '100%',
    maxWidth: 340,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    paddingBottom: 12,
    marginBottom: 20,
  },
  badgeContainer: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderColor: '#8B5CF6',
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#8B5CF6',
    letterSpacing: 1,
  },
  subtitleText: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.4)',
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    aspectRatio: 1.5,
    backgroundColor: '#0D1320',
    borderColor: '#8B5CF6',
    borderWidth: 2,
    borderRadius: 24,
    padding: 20,
    justifyContent: 'space-between',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appIconWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  appTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.5,
  },
  appMeta: {
    fontSize: 8,
    color: '#8B5CF6',
    marginTop: 2,
    fontWeight: 'bold',
  },
  counter: {
    backgroundColor: '#06080F',
    borderColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  counterText: {
    fontSize: 8,
    color: '#FFC857',
    fontWeight: 'bold',
  },
  unlockedText: {
    fontSize: 8,
    color: '#10B981',
    fontWeight: 'bold',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  stadiumGlowScreen: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 36,
    marginBottom: 6,
  },
  headline: {
    fontSize: 9.5,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: 'bold',
    textAlign: 'center',
    paddingHorizontal: 8,
    lineHeight: 14,
  },
  progressBarWrapper: {
    width: 160,
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    marginTop: 14,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#8B5CF6',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
    paddingTop: 8,
  },
  footerText: {
    fontSize: 7.5,
    color: 'rgba(255,255,255,0.25)',
    letterSpacing: 0.8,
    fontWeight: '900',
  },
  drsStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 200, 87, 0.1)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 4,
  },
  ctaButtonText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FFC857',
  },
  actionButtons: {
    marginTop: 32,
    width: '100%',
    maxWidth: 340,
    gap: 12,
  },
  claimBtn: {
    width: '100%',
    paddingVertical: 15,
    backgroundColor: '#FFC857',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#FFC857',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  claimBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 0.5,
  },
  disabledBtn: {
    width: '100%',
    paddingVertical: 15,
    backgroundColor: '#0D1320',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtnText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: 'rgba(255,255,255,0.25)',
    letterSpacing: 0.5,
  },
  cancelBtn: {
    width: '100%',
    paddingVertical: 14,
    borderColor: '#FF3B5C',
    borderWidth: 1.5,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  cancelBtnText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FF3B5C',
    letterSpacing: 0.5,
  },
  complianceText: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.25)',
    marginTop: 24,
    textAlign: 'center',
    letterSpacing: 0.8,
    fontWeight: '900',
  },
});
