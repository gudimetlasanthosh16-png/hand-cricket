import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  StyleSheet, 
  TouchableOpacity, 
  Image,
  Dimensions,
  SafeAreaView
} from 'react-native';
import { Sparkles, ArrowRight, X } from 'lucide-react-native';
import { audio } from '../utils/AudioEngine';

interface AppOpenAdModalProps {
  onClose: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function AppOpenAdModal({ onClose }: AppOpenAdModalProps) {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleDismiss = () => {
    audio.playTap();
    onClose();
  };

  return (
    <Modal visible={true} transparent={false} animationType="fade">
      <SafeAreaView style={styles.container}>
        {/* Top bar with ad label and countdown / skip button */}
        <View style={styles.topBar}>
          <View style={styles.adBadge}>
            <Text style={styles.adBadgeText}>ADVERTISEMENT</Text>
          </View>

          {countdown > 0 ? (
            <View style={styles.countdownContainer}>
              <Text style={styles.countdownText}>App opens in {countdown}s</Text>
            </View>
          ) : (
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={handleDismiss}
              style={styles.skipBtn}
            >
              <Text style={styles.skipBtnText}>Continue to App</Text>
              <ArrowRight size={14} color="#000000" />
            </TouchableOpacity>
          )}
        </View>

        {/* Cinematic Premium Sponsor Showcase */}
        <View style={styles.content}>
          <View style={styles.sponsorBadge}>
            <Sparkles size={16} color="#FFC857" style={{ marginRight: 6 }} />
            <Text style={styles.sponsorBadgeText}>PREMIUM PARTNER SPOTLIGHT</Text>
          </View>

          <View style={styles.appCard}>
            <View style={styles.cardHeader}>
              <View style={styles.appLogo}>
                <Text style={{ fontSize: 32 }}>🏏</Text>
              </View>
              <View style={styles.appMeta}>
                <Text style={styles.appName}>CrickHands Pro</Text>
                <Text style={styles.appDeveloper}>Arena Gaming Inc.</Text>
              </View>
            </View>

            <Text style={styles.appTagline}>
              Slam boundaries, unlock premium stadiums, play ad-free, and dominate the world championship cup!
            </Text>

            <View style={styles.ratingRow}>
              <Text style={styles.stars}>★★★★★</Text>
              <Text style={styles.downloads}>4.9 • 10M+ Duels</Text>
            </View>

            {/* Simulated Action Button */}
            <TouchableOpacity 
              activeOpacity={0.9}
              onPress={handleDismiss}
              style={styles.actionBtn}
            >
              <Text style={styles.actionBtnText}>INSTALL & JOIN THE CHAMPIONSHIP</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Brand/Compliance Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Google AdMob Test Ads System</Text>
          <Text style={styles.disclaimer}>Tap 'Continue to App' above to return to the CrickHands arena</Text>
        </View>

        {/* Big visual closing action */}
        {countdown === 0 && (
          <TouchableOpacity 
            activeOpacity={0.8}
            onPress={handleDismiss}
            style={styles.floatingCloseBtn}
          >
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1320', // deep premium dark mode blue
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  adBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  adBadgeText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 1,
  },
  countdownContainer: {
    backgroundColor: 'rgba(255, 200, 87, 0.15)',
    borderColor: '#FFC857',
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  countdownText: {
    color: '#FFC857',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  skipBtn: {
    backgroundColor: '#FFC857', // gold theme
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#000000',
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  skipBtnText: {
    color: '#000000',
    fontSize: 10.5,
    fontWeight: '900',
    marginRight: 6,
    letterSpacing: 0.5,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sponsorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderColor: '#8B5CF6',
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 24,
  },
  sponsorBadgeText: {
    color: '#8B5CF6',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1,
  },
  appCard: {
    backgroundColor: '#FFFFFF', // premium comic paper white card
    borderColor: '#000000',
    borderWidth: 3.5,
    borderRadius: 28,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    shadowColor: '#000000',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  appLogo: {
    width: 60,
    height: 60,
    backgroundColor: '#1E5E3A', // Turf Green logo background
    borderColor: '#000000',
    borderWidth: 2.5,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  appMeta: {
    justifyContent: 'center',
  },
  appName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 0.5,
  },
  appDeveloper: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(0,0,0,0.4)',
    marginTop: 2,
  },
  appTagline: {
    fontSize: 12.5,
    color: '#000000',
    fontWeight: '700',
    lineHeight: 18,
    marginBottom: 16,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopColor: 'rgba(0,0,0,0.06)',
    borderTopWidth: 1.5,
    paddingTop: 12,
    marginBottom: 20,
  },
  stars: {
    color: '#F59E0B',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  downloads: {
    color: 'rgba(0,0,0,0.5)',
    fontSize: 10.5,
    fontWeight: '800',
  },
  actionBtn: {
    backgroundColor: '#E67E22', // orange theme button
    borderColor: '#000000',
    borderWidth: 2.5,
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.25)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  disclaimer: {
    color: 'rgba(255, 255, 255, 0.15)',
    fontSize: 8,
    fontWeight: '700',
    marginTop: 4,
  },
  floatingCloseBtn: {
    position: 'absolute',
    bottom: SCREEN_HEIGHT * 0.08,
    alignSelf: 'center',
    backgroundColor: '#FF3B5C', // red close button
    borderColor: '#000000',
    borderWidth: 2.5,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  }
});
