import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView, 
  StatusBar, 
  Animated, 
  Vibration,
  Modal,
  Platform,
  Dimensions,
  TextInput,
  Image,
  ImageBackground,
  Linking,
  Alert
} from 'react-native';
import { 
  Play, 
  Award, 
  RotateCcw, 
  Home, 
  Info, 
  Trophy, 
  Zap, 
  ChevronLeft,
  ChevronRight, 
  Volume2, 
  VolumeX, 
  HelpCircle, 
  Sparkles,
  Smartphone,
  Flame,
  User,
  Cpu
} from 'lucide-react-native';


// Relative Imports
import { GameMode, PlayerStats, GameState, ChaseScenario, GameSettings } from './src/types';
import { audio } from './src/utils/AudioEngine';
import { CHASE_SCENARIOS } from './src/data/chaseScenarios';
import CricketHand from './src/components/CricketHand';
import RewardedAdModal from './src/components/RewardedAdModal';
import AppOpenAdModal from './src/components/AppOpenAdModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Asset } from 'expo-asset';
const AppLogo = require('./src/logo.png');

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_SMALL_SCREEN = SCREEN_HEIGHT < 760;

const GESTURES = {
  1: { emoji: '☝️', label: 'Single' },
  2: { emoji: '✌️', label: 'Double' },
  3: { emoji: '🤟', label: 'Triple' },
  4: { emoji: '🖖', label: 'Boundary Four' },
  5: { emoji: '✋', label: 'Five Runs' },
  6: { emoji: '👊', label: 'Sizzling Sixer' }
};

const DEFAULT_STATS: PlayerStats = {
  quickMatchWins: 0,
  quickMatchPlayed: 0,
  endlessHighScore: 0,
  chaseLevelsCompleted: 0,
  totalRuns: 0,
  totalBalls: 0,
  totalWicketsTaken: 0
};

const StadiumBackground = () => (
  <View style={styles.bgOutfieldContainer} pointerEvents="none">
    <View style={styles.bgOutfieldRing1} />
    <View style={styles.bgOutfieldRing2} />
    <View style={styles.bgPitchOutline}>
      <View style={styles.bgBowlingCreaseTop} />
      <View style={styles.bgBowlingCreaseBottom} />
    </View>
  </View>
);

export default function App() {
  const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0;
  
  // --- Game Engine Core States ---
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [assetsLoaded, setAssetsLoaded] = useState<boolean>(false);
  const [activeScreen, setActiveScreen] = useState<'home' | 'lobby' | 'game' | 'results' | 'stats' | 'help'>('home');
  const [lobbyMode, setLobbyMode] = useState<GameMode>('quick');

  // Preload and cache local assets
  useEffect(() => {
    async function loadAssets() {
      try {
        const imageAssets = [
          require('./src/logo.png'),
          require('./src/home_stadium.png'),
          require('./src/navbar_banner.png'),
          require('./src/quick_match.png'),
          require('./src/endless_run.png'),
          require('./src/chase_cup.png'),
        ];
        const cacheImages = imageAssets.map(image => {
          return Asset.fromModule(image).downloadAsync();
        });
        await Promise.all(cacheImages);
      } catch (e) {
        console.warn('Failed to cache images:', e);
      } finally {
        setAssetsLoaded(true);
      }
    }
    loadAssets();
  }, []);
  
  // Settings
  const [settings, setSettings] = useState<GameSettings>({
    soundEnabled: true,
    vibrationEnabled: true,
    difficulty: 'normal',
  });

  // Difficulty, combo, and recovery states
  const [combo, setCombo] = useState<number>(0);
  const [retryCount, setRetryCount] = useState<number>(0);
  const [showInstantRecovery, setShowInstantRecovery] = useState<boolean>(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState<boolean>(false);

  // Player Profile states
  const [playerName, setPlayerName] = useState<string>('You');
  const [showNamePrompt, setShowNamePrompt] = useState<boolean>(false);
  const [inputName, setInputName] = useState<string>('');
  const player2Name = 'Opponent';

  // Smart Adaptive AI Learning matrices & transition trackers (Markov Predictor Engine)
  const [playerChoiceCounts, setPlayerChoiceCounts] = useState<Record<number, number>>({
    1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0
  });
  const [lastPlayerMove, setLastPlayerMove] = useState<number | null>(null);
  const [playerTransitions, setPlayerTransitions] = useState<Record<number, Record<number, number>>>({
    1: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0},
    2: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0},
    3: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0},
    4: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0},
    5: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0},
    6: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0},
  });
  const [playerHistory, setPlayerHistory] = useState<number[]>([]);

  // Player Stats Storage
  const [stats, setStats] = useState<PlayerStats>(DEFAULT_STATS);

  // Play Setup (Toss & Role decisions)
  const [showToss, setShowToss] = useState<boolean>(false);
  const [tossChoice, setTossChoice] = useState<'heads' | 'tails' | null>(null);
  const [tossResult, setTossResult] = useState<'won' | 'lost' | null>(null);
  const [tossSelectedRole, setTossSelectedRole] = useState<'bat' | 'bowl' | null>(null);

  const [game, setGame] = useState<GameState>({
    mode: 'quick',
    isPlaying: false,
    isGameOver: false,
    score: 0,
    wickets: 0,
    maxWickets: 1,
    balls: 0,
    maxBalls: 120, // default high limit
    target: null,
    innings: 1,
    userChoice: null,
    currentRole: 'bat',
    lastPlayerNum: null,
    lastComputerNum: null,
    outOccurred: false,
    statusMessage: "Play your run strategy!",
    revivesUsed: 0,
    chaseScenario: null
  });

  const gameRef = useRef(game);
  const activeScreenRef = useRef(activeScreen);

  useEffect(() => { gameRef.current = game; }, [game]);
  useEffect(() => { activeScreenRef.current = activeScreen; }, [activeScreen]);

  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  // Load stats and settings from local storage on startup
  useEffect(() => {
    const loadStoredData = async () => {
      try {
        const storedStats = await AsyncStorage.getItem('@player_stats');
        const storedSettings = await AsyncStorage.getItem('@game_settings');
        const storedName = await AsyncStorage.getItem('@user_name');
        
        if (storedStats) {
          setStats(JSON.parse(storedStats));
        }
        if (storedSettings) {
          setSettings(JSON.parse(storedSettings));
        }
        if (storedName) {
          setPlayerName(storedName);
        } else {
          setShowNamePrompt(true);
        }
      } catch (error) {
        // Silently catch to prevent terminal spam before Metro restart
      } finally {
        setIsLoaded(true);
      }
    };
    loadStoredData();
  }, []);

  // Save stats when they change
  useEffect(() => {
    if (!isLoaded) return;
    const saveStats = async () => {
      try {
        await AsyncStorage.setItem('@player_stats', JSON.stringify(stats));
      } catch (error) {
        // Silently catch to prevent terminal spam before Metro restart
      }
    };
    saveStats();
  }, [stats, isLoaded]);

  // Save settings when they change
  useEffect(() => {
    if (!isLoaded) return;
    const saveSettings = async () => {
      try {
        await AsyncStorage.setItem('@game_settings', JSON.stringify(settings));
      } catch (error) {
        // Silently catch to prevent terminal spam before Metro restart
      }
    };
    saveSettings();
  }, [settings, isLoaded]);

  const handleSaveName = async (name: string) => {
    const trimmed = name.trim();
    if (trimmed.length > 0) {
      setPlayerName(trimmed);
      setShowNamePrompt(false);
      try {
        await AsyncStorage.setItem('@user_name', trimmed);
      } catch (error) {
        // Silently catch
      }
    }
  };

  // Visual/Animation details
  const [screenLog, setScreenLog] = useState<{ id: number; text: string; type: 'info' | 'score' | 'out' | 'commentary' }[]>([]);
  const [showRewardedAd, setShowRewardedAd] = useState<boolean>(false);
  const [showInterstitialAd, setShowInterstitialAd] = useState<boolean>(false);
  const [showAppOpenAd, setShowAppOpenAd] = useState<boolean>(false);
  const [matchesPlayedCount, setMatchesPlayedCount] = useState<number>(0);
  const [pendingWicketValue, setPendingWicketValue] = useState<number | null>(null);
  const [resultsRetryCount, setResultsRetryCount] = useState<number>(0);
  const [isRetryingWithAd, setIsRetryingWithAd] = useState<boolean>(false);
  const [matchWon, setMatchWon] = useState<boolean | null>(null);
  const [inningsTransition, setInningsTransition] = useState<{
    show: boolean;
    score: number;
    target: number;
    prevRole: 'bat' | 'bowl';
  } | null>(null);

  // Delivery animated/processing lock
  const [isPitching, setIsPitching] = useState<boolean>(false);

  // Performance tracks
  const [userBattingScore, setUserBattingScore] = useState<number>(0);
  const [computerBattingScore, setComputerBattingScore] = useState<number>(0);
  const [userBattingWickets, setUserBattingWickets] = useState<number>(0);
  const [computerBattingWickets, setComputerBattingWickets] = useState<number>(0);

  // --- Premium UI Overhaul States & Refs ---
  const [matchMessage, setMatchMessage] = useState<string | null>(null);
  const [hitStreak, setHitStreak] = useState<number>(0);
  
  // Animation Refs for Physics Camera Shake and Red Overlay Flash
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const flashAnim = useRef(new Animated.Value(0)).current;
  const introOpacity = useRef(new Animated.Value(0)).current;
  const introScale = useRef(new Animated.Value(0.5)).current;
  const bannerTranslateX = useRef(new Animated.Value(-350)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;
  const ring4 = useRef(new Animated.Value(0)).current;
  const batsmanScale = useRef(new Animated.Value(1)).current;
  // Stores AI decision between Phase 2 (reveal) and Phase 3 (resolve)
  const pendingComputerNum = useRef<number>(1);

  // Auto-clear match notifications after 1500ms
  useEffect(() => {
    if (matchMessage) {
      const timer = setTimeout(() => {
        setMatchMessage(null);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [matchMessage]);

  const triggerCameraShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 9, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -9, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  };

  const triggerRedFlash = () => {
    flashAnim.setValue(0);
    Animated.sequence([
      Animated.timing(flashAnim, { toValue: 0.65, duration: 80, useNativeDriver: true }),
      Animated.timing(flashAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  };

  const getAIMood = () => {
    if (!game.isPlaying) return { name: 'Calm', color: '#1B4D3E', emoji: '🟢' };
    const isCompBatting = game.currentRole === 'bowl'; // when currentRole === 'bowl', player is bowling, computer is batting
    const isLastWicket = game.wickets >= game.maxWickets - 1;
    
    // Check if player has a highly predictable move
    let hasPredictableMove = false;
    if (lastPlayerMove !== null) {
      const transitions = playerTransitions[lastPlayerMove];
      for (const k of Object.keys(transitions)) {
        if (transitions[Number(k)] >= 3) {
          hasPredictableMove = true;
          break;
        }
      }
    }

    if (isCompBatting) {
      if (isLastWicket) {
        return { name: 'Defensive', color: '#F4E0A5', emoji: '🟡' }; // flat sandy crease beige
      }
      if (game.target !== null) {
        const runsNeeded = game.target - game.score;
        const ballsLeft = game.maxBalls - game.balls;
        if (ballsLeft > 0 && (runsNeeded / ballsLeft) * 6 > 9.5) {
          return { name: 'Aggressive', color: '#C0392B', emoji: '🔴' }; // leather cherry red
        }
      }
      return { name: 'Calm', color: '#1B4D3E', emoji: '🟢' }; // turf green
    } else {
      // Computer is bowling
      if (hasPredictableMove) {
        return { name: 'Predicting', color: '#2980B9', emoji: '🔵' }; // comic slate blue
      }
      if (game.score >= 24 || (game.target !== null && game.target - game.score <= 8)) {
        return { name: 'Aggressive', color: '#C0392B', emoji: '🔴' }; // leather cherry red
      }
      return { name: 'Calm', color: '#1B4D3E', emoji: '🟢' };
    }
  };

  const getDynamicStadiumStyle = () => {
    const mood = getAIMood();
    const isWicketFlash = game.outOccurred;
    const isHighStreak = hitStreak >= 3;
    
    let backgroundColor = '#1B4D3E'; // vibrant comic turf green
    let borderColor = '#000000'; // thick ink outline black
    let floodlightGlow = 'rgba(0, 0, 0, 0.05)';

    if (isWicketFlash) {
      backgroundColor = '#C0392B'; // flat leather cherry red
      borderColor = '#000000';
      floodlightGlow = 'rgba(0, 0, 0, 0.08)';
    } else if (isHighStreak) {
      backgroundColor = '#E67E22'; // willow wood gold
      borderColor = '#000000';
      floodlightGlow = 'rgba(0, 0, 0, 0.08)';
    } else if (mood.name === 'Aggressive') {
      backgroundColor = '#C0392B'; // flat leather cherry red
      borderColor = '#000000';
      floodlightGlow = 'rgba(0, 0, 0, 0.08)';
    } else if (mood.name === 'Predicting') {
      backgroundColor = '#2980B9'; // comic slate blue
      borderColor = '#000000';
      floodlightGlow = 'rgba(0, 0, 0, 0.08)';
    } else if (mood.name === 'Defensive') {
      backgroundColor = '#F4E0A5'; // sandy crease beige
      borderColor = '#000000';
      floodlightGlow = 'rgba(0, 0, 0, 0.05)';
    }

    return { backgroundColor, borderColor, floodlightGlow };
  };

  // Splash countdown & Intro Animation: Start intro animations immediately on mount
  useEffect(() => {
    // 1. Initial fade-in & scale to normal
    introOpacity.setValue(0);
    introScale.setValue(0.6);
    bannerTranslateX.setValue(-350);

    // Fade in and slide the text banner quickly
    const introAnim = Animated.parallel([
      Animated.timing(introOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.spring(introScale, {
        toValue: 1.0,
        friction: 6,
        tension: 30,
        useNativeDriver: true,
      }),
      Animated.timing(bannerTranslateX, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      })
    ]);
    introAnim.start();

    return () => {
      introAnim.stop();
    };
  }, []);

  // Splash countdown outro: Plays exit transition after 1600ms (caching assets runs in background)
  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(introOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(introScale, {
          toValue: 3.8, // Smoothly scale up to 3.8x for a cinema-like zoom-out effect!
          duration: 550,
          useNativeDriver: true,
        }),
        Animated.timing(bannerTranslateX, {
          toValue: 400, // Slide the action banner off the screen
          duration: 450,
          useNativeDriver: true,
        })
      ]).start(() => {
        setShowSplash(false);
        setShowAppOpenAd(false);
      });
    }, 1600);

    return () => {
      clearTimeout(timer);
    };
  }, []);



  const toggleSoundSetting = () => {
    const newVal = !settings.soundEnabled;
    const updated = { ...settings, soundEnabled: newVal };
    setSettings(updated);
    audio.setEnabled(newVal);
    audio.playTap();
  };

  const toggleVibrationSetting = () => {
    const newVal = !settings.vibrationEnabled;
    const updated = { ...settings, vibrationEnabled: newVal };
    setSettings(updated);
    audio.playTap();
  };

  const triggerVibrate = (duration: number = 30) => {
    if (settings.vibrationEnabled) {
      try {
        Vibration.vibrate(duration);
      } catch (e) {}
    }
  };



  // --- Commentary Engine ---
  const pushLog = (text: string, type: 'info' | 'score' | 'out' | 'commentary') => {
    setScreenLog((prev: { id: number; text: string; type: 'info' | 'score' | 'out' | 'commentary' }[]) => [{ id: Date.now() + Math.random(), text, type }, ...prev.slice(0, 10)]);
  };

  const getCommentary = (
    num: number, 
    role: 'bat' | 'bowl', 
    isWicket: boolean
  ): string => {
    if (isWicket) {
      const wicketQuotes = [
        "OH MY! Clean bowled! Completely beaten by the drift!",
        "OUT! Absolute stunned silence in the stadium! What a catch!",
        "GOT HIM! The finger goes up! The bowler is ecstatic!",
        "WICKET! Deceived by the speed, direct hit on the off-stump!",
        "GONE! A mistimed shot straight into the hands of deep mid-wicket!"
      ];
      return wicketQuotes[Math.floor(Math.random() * wicketQuotes.length)];
    }

    if (role === 'bat') {
      if (num === 6) {
        return "🚀 MONSTER SIXER! Smashed all the way over the stadium roof!";
      }
      if (num === 4) {
        return "🔥 BOUNDARY! Pierced the outfield gap with pure textbook timing!";
      }
      if (num === 5) {
        return "✋ Brilliant placement! Sneaked a highly valuable five runs!";
      }
      const batQuotes = [
        "Smacked through the cover outline perfectly!",
        "A delicate wristy flick down the leg side!",
        "Defended solidly back to the bowler.",
        "Beautiful footwork finding the gap for runs!",
        "Deft touch into the point region for a quick run."
      ];
      return batQuotes[Math.floor(Math.random() * batQuotes.length)];
    } else {
      if (num === 6) {
        return "🚀 AI SMASH! A colossal six over the long-on boundary!";
      }
      if (num === 4) {
        return "🔥 AI BOUNDARY! Exquisite placement piercing the cover fielders!";
      }
      const bowlQuotes = [
        "AI played a solid defensive block.",
        "Quick running between the wickets, rotating strike.",
        "AI charges down the crease to lock in the run.",
        "A clever flick off the pad lines."
      ];
      return bowlQuotes[Math.floor(Math.random() * bowlQuotes.length)];
    }
  };

  // --- Setup / Initialization ---
  const launchQuickMatchToss = () => {
    audio.playTap();
    triggerVibrate();
    setShowToss(true);
    setTossChoice(null);
    setTossResult(null);
    setTossSelectedRole(null);
  };

  const handleTossChoice = (choice: 'heads' | 'tails') => {
    audio.playTap();
    setTossChoice(choice);
    const coinFlip = Math.random() < 0.5 ? 'heads' : 'tails';
    const won = choice === coinFlip;
    setTossResult(won ? 'won' : 'lost');

    // For both multiplayer and solo: if toss lost, auto-assign opposite role
    if (!won) {
      const compPick = Math.random() < 0.5 ? 'bat' : 'bowl';
      setTossSelectedRole(compPick === 'bat' ? 'bowl' : 'bat');
    }
  };



  const startQuickMatchAfterToss = (chosenRole: 'bat' | 'bowl') => {
    audio.playTap();
    setShowToss(false);
    
    setScreenLog([]);
    pushLog("Quick Match commenced!", "info");
    pushLog(`Format: 10 Wickets. You elected to ${chosenRole === 'bat' ? 'Bat first' : 'Bowl first'}!`, "commentary");

    setUserBattingScore(0);
    setComputerBattingScore(0);
    setUserBattingWickets(0);
    setComputerBattingWickets(0);
    setCombo(0);
    setRetryCount(0);
    setResultsRetryCount(0);

    setGame({
      mode: 'quick',
      isPlaying: true,
      isGameOver: false,
      score: 0,
      wickets: 0,
      maxWickets: 10,
      balls: 0,
      maxBalls: 120,
      target: null,
      innings: 1,
      userChoice: chosenRole,
      currentRole: chosenRole,
      lastPlayerNum: null,
      lastComputerNum: null,
      outOccurred: false,
      statusMessage: chosenRole === 'bat' ? "Score as many runs as possible!" : "Restrict the computer to a low score!",
      revivesUsed: 0,
      chaseScenario: null
    });
    
    setActiveScreen('game');
  };

  const startEndlessMode = () => {
    audio.playTap();
    setScreenLog([]);
    pushLog("Endless Mode Started! Play until 10 Wickets are lost.", "info");
    pushLog("Surpass your endless high score!", "commentary");

    setUserBattingScore(0);
    setComputerBattingScore(0);
    setUserBattingWickets(0);
    setComputerBattingWickets(0);
    setCombo(0);
    setRetryCount(0);
    setResultsRetryCount(0);

    setGame({
      mode: 'endless',
      isPlaying: true,
      isGameOver: false,
      score: 0,
      wickets: 0,
      maxWickets: 10,
      balls: 0,
      maxBalls: 9999,
      target: null,
      innings: 1,
      userChoice: 'bat',
      currentRole: 'bat',
      lastPlayerNum: null,
      lastComputerNum: null,
      outOccurred: false,
      statusMessage: "Build massive streaks. Surpass your high score!",
      revivesUsed: 0,
      chaseScenario: null
    });

    setActiveScreen('game');
  };

  const startChaseScenario = (scenario: ChaseScenario) => {
    audio.playTap();
    setScreenLog([]);
    pushLog(`Scenario Loaded: ${scenario.title}`, "info");
    pushLog(`Goal: Target ${scenario.target} Runs in ${scenario.ballsAllowed} Balls with ${scenario.wicketsAllowed} Wickets!`, "commentary");

    setUserBattingScore(0);
    setComputerBattingScore(0);
    setUserBattingWickets(0);
    setComputerBattingWickets(0);
    setCombo(0);
    setRetryCount(0);
    setResultsRetryCount(0);

    setGame({
      mode: 'chase',
      isPlaying: true,
      isGameOver: false,
      score: 0,
      wickets: 0,
      maxWickets: scenario.wicketsAllowed,
      balls: 0,
      maxBalls: scenario.ballsAllowed,
      target: scenario.target,
      innings: 1,
      userChoice: 'bat',
      currentRole: 'bat',
      lastPlayerNum: null,
      lastComputerNum: null,
      outOccurred: false,
      statusMessage: `Chase ${scenario.target} Runs in ${scenario.ballsAllowed} balls!`,
      revivesUsed: 0,
      chaseScenario: scenario
    });

    setActiveScreen('game');
  };

  // --- Smart Adaptive AI ---
  const generateSmarterComputerNumber = (
    computerRole: 'bat' | 'bowl',
    playerNumber: number,
    realTimeCounts: Record<number, number>,
    realTimeTransitions: Record<number, Record<number, number>>,
    realTimeLastMove: number | null,
    realTimeHistory: number[]
  ): { chosenVal: number; strategyComment: string } => {
    let guessedPlayerMove = 1;
    let predictionMethod = "";
    const difficulty = settings.difficulty; // 'easy' | 'normal' | 'hard' | 'extreme'

    // Determine the player's next move prediction G
    if (difficulty === 'easy' || difficulty === 'normal' || difficulty === 'hard') {
      // Easy & Medium: 30% chance to guess player's previous move, 70% random guess
      const previousMove = realTimeLastMove !== null ? realTimeLastMove : (realTimeHistory.length > 0 ? realTimeHistory[realTimeHistory.length - 1] : null);
      const roll = Math.random();
      if (roll < 0.30 && previousMove !== null && previousMove >= 1 && previousMove <= 6) {
        guessedPlayerMove = previousMove;
        predictionMethod = "30% previous pattern repetition guess";
      } else {
        guessedPlayerMove = Math.floor(Math.random() * 6) + 1;
        predictionMethod = "70% random baseline prediction";
      }
    } else {
      // Smart (Extreme / Smart): Track the last 5 player moves
      const histLen = realTimeHistory.length;
      if (histLen >= 3) {
        const lastMoves = realTimeHistory.slice(Math.max(0, histLen - 5));
        
        // Count frequencies of each throw
        const counts: Record<number, number> = {};
        lastMoves.forEach(n => {
          counts[n] = (counts[n] || 0) + 1;
        });

        // Find the most frequent number
        let maxCount = 0;
        let candidate = 1;
        for (const key of Object.keys(counts).map(Number)) {
          if (counts[key] > maxCount) {
            maxCount = counts[key];
            candidate = key;
          }
        }

        if (maxCount > 1) {
          // Play the most frequent number with high priority (70%), or random (30%)
          if (Math.random() < 0.70) {
            guessedPlayerMove = candidate;
            predictionMethod = `Smart pattern predictor (Frequent move tracker: ${candidate})`;
          } else {
            guessedPlayerMove = Math.floor(Math.random() * 6) + 1;
            predictionMethod = "Smart random entropy variance";
          }
        } else {
          // All unique: remain unpredictable by playing completely random
          guessedPlayerMove = Math.floor(Math.random() * 6) + 1;
          predictionMethod = "Smart random unpredictable baseline";
        }
      } else {
        // Less than 3 moves: remain unpredictable
        guessedPlayerMove = Math.floor(Math.random() * 6) + 1;
        predictionMethod = "Smart random initial baseline";
      }
    }

    let chosenVal = 1;
    let strategyComment = "";

    if (computerRole === 'bowl') {
      // Bowling AI wants to MATCH the player's choice to get them OUT
      chosenVal = guessedPlayerMove;
      
      const standardPitches = [
        "pitched a deceptive off-spinner outside off-stump",
        "slung a fast, short-pitched bouncer on target crease",
        "delivered a looping full toss searching for a wicket",
        "swung a full length inswinger hitting the stumps line",
        "delivered a steady leg-break with maximum drift"
      ];
      const pitchText = standardPitches[Math.floor(Math.random() * standardPitches.length)];
      strategyComment = `👤 Opponent Bowler ${pitchText} (predicted your choice via ${predictionMethod}).`;
    } else {
      // Batting AI wants to AVOID the player's choice (avoid matching the bowler)
      const otherChoices = [1, 2, 3, 4, 5, 6].filter(n => n !== guessedPlayerMove);
      chosenVal = otherChoices[Math.floor(Math.random() * otherChoices.length)];
      
      const batStances: Record<number, string> = {
        1: "played a delicate single into the covers",
        2: "flicked a classy double off the hips",
        3: "swept fine down to deep fine leg for a risky triple",
        4: "unleashed a ferocious cover drive boundary",
        5: "threaded an unusual reverse sweep past point",
        6: "smashed a majestic straight six over the boundary line"
      };
      const stance = batStances[chosenVal] || "struck a steady shot";
      strategyComment = `👤 Opponent Batsman predicted you would bowl ${guessedPlayerMove} (${predictionMethod}) and ${stance} to score ${chosenVal} runs!`;
    }

    // Safety fallback
    if (chosenVal < 1 || chosenVal > 6) {
      chosenVal = Math.floor(Math.random() * 6) + 1;
    }

    return { chosenVal, strategyComment };

    // Safety fallback
    if (chosenVal < 1 || chosenVal > 6) {
      chosenVal = Math.floor(Math.random() * 6) + 1;
    }

    return { chosenVal, strategyComment };
  };

  // --- High Pressure Detection ---
  const isHighPressure = (): boolean => {
    if (!game.isPlaying) return false;
    if (game.target !== null) {
      return (game.target - game.score) <= 5 && game.score > 0;
    }
    if (game.mode === 'endless' && stats.endlessHighScore > 0) {
      const gap = stats.endlessHighScore - game.score;
      return gap >= 0 && gap <= 5;
    }
    return false;
  };

  // --- Instant Recovery Handler ---
  const handleInstantRecovery = () => {
    setShowInstantRecovery(false);
    const newRetry = retryCount + 1;
    setRetryCount(newRetry);
    const newWickets = Math.max(0, game.wickets - 1);
    setGame((prev: GameState) => ({
      ...prev,
      wickets: newWickets,
      isGameOver: false,
      outOccurred: false,
      statusMessage: '⚡ INSTANT RECOVERY! Keep your streak alive!'
    }));
    if (game.currentRole === 'bat') {
      setUserBattingWickets(newWickets);
    } else {
      setComputerBattingWickets(newWickets);
    }
    pushLog('⚡ Instant Recovery activated! 1 Wicket returned.', 'info');
  };

  // --- Hand Cricket Action Dispatch ---
  const executePlayRound = (playerNumber: number) => {
    if (game.isGameOver) return;

    audio.playTap();
    triggerVibrate(20);

    // 1. Calculate real-time updated frequency count
    const realTimeCounts = { ...playerChoiceCounts };
    realTimeCounts[playerNumber] = (realTimeCounts[playerNumber] || 0) + 1;

    // 2. Calculate real-time updated transitions
    const realTimeTransitions = { ...playerTransitions };
    if (lastPlayerMove !== null) {
      const nextRow = { ...realTimeTransitions[lastPlayerMove] };
      nextRow[playerNumber] = (nextRow[playerNumber] || 0) + 1;
      realTimeTransitions[lastPlayerMove] = nextRow;
    }

    // 3. Calculate real-time updated history
    const realTimeHistory = [...playerHistory, playerNumber].slice(-10);

    // Save states for subsequent rounds
    setPlayerChoiceCounts(realTimeCounts);
    setPlayerTransitions(realTimeTransitions);
    setPlayerHistory(realTimeHistory);
    setLastPlayerMove(playerNumber);

    const computerRole = game.currentRole === 'bat' ? 'bowl' : 'bat';
    
    // Call updated generateSmarterComputerNumber with real-time variables
    const aiResult = generateSmarterComputerNumber(
      computerRole,
      playerNumber,
      realTimeCounts,
      realTimeTransitions,
      lastPlayerMove,
      realTimeHistory
    );
    
    const computerNumber = aiResult.chosenVal;
    const isOut = playerNumber === computerNumber;
    
    // Log the AI strategic thought process in real-time
    pushLog(aiResult.strategyComment, 'commentary');
    
    const nextBalls = game.balls + 1;
    let nextScore = game.score;
    let nextWickets = game.wickets;
    let nextStatusMessage = "";
    let nextOutOccurred = false;

    if (game.currentRole === 'bat') {
      if (isOut) {
        nextWickets += 1;
        nextOutOccurred = true;
        audio.playOut();
        setHitStreak(0);
        setCombo(0);
        setMatchMessage("OUT!");
        triggerCameraShake();
        triggerRedFlash();
        
        const comm = getCommentary(playerNumber, 'bat', true);
        pushLog(comm, 'out');
        
        nextStatusMessage = "A perfect catch! You are OUT.";
      } else {
        nextScore += playerNumber;
        audio.playScore(playerNumber >= 4 ? 2 : 1);
        setHitStreak(prev => prev + 1);
        setCombo(prev => prev + 1);
        
        if (playerNumber === 6) {
          setMatchMessage("🚀 SIZZLING SIX!");
        } else if (playerNumber === 4) {
          setMatchMessage("🔥 BOUNDARY FOUR!");
        } else {
          setMatchMessage(null);
        }

        const comm = getCommentary(playerNumber, 'bat', false);
        pushLog(comm, 'commentary');

        // Celebrating half-century and century milestones
        const isHalfCentury = nextScore >= 50 && game.score < 50;
        const isCentury = nextScore >= 100 && game.score < 100;
        if (isCentury) {
          setMatchMessage("💯 CENTURY!");
          audio.playCheer();
          pushLog("💯 MAGNIFICENT CENTURY! The entire crowd stands up to salute an absolute masterclass!", "info");
        } else if (isHalfCentury) {
          setMatchMessage("🏏 FIFTY!");
          audio.playCheer();
          pushLog("🎉 CLASSY HALF-CENTURY! Fifty runs in the bag! A brilliant milestone!", "info");
        }
      }
      setUserBattingScore(nextScore);
      setUserBattingWickets(nextWickets);
    } 
    else {
      if (isOut) {
        nextWickets += 1;
        nextOutOccurred = true;
        audio.playOut();
        audio.playCheer();
        setHitStreak(0);
        setCombo(0);
        setMatchMessage("💀 WICKET TAKEN!");
        triggerCameraShake();
        triggerRedFlash();
        
        const comm = getCommentary(computerNumber, 'bowl', true);
        pushLog(comm, 'out');
        
        nextStatusMessage = "You bowled the Opponent out!";
      } else {
        nextScore += computerNumber;
        audio.playScore(1);
        setHitStreak(0);
        
        if (computerNumber === 6) {
          setMatchMessage("🚀 OPPONENT SIZZLING SIX!");
        } else if (computerNumber === 4) {
          setMatchMessage("🔥 OPPONENT BOUNDARY FOUR!");
        } else {
          setMatchMessage(null);
        }

        const comm = getCommentary(computerNumber, 'bowl', false);
        pushLog(comm, 'commentary');

        // AI Milestones
        const isHalfCentury = nextScore >= 50 && game.score < 50;
        const isCentury = nextScore >= 100 && game.score < 100;
        if (isCentury) {
          setMatchMessage("💯 OPPONENT CENTURY!");
          audio.playCheer();
          pushLog("💯 HATS OFF! Opponent has completed a magnificent Century! What an innings!", "info");
        } else if (isHalfCentury) {
          setMatchMessage("🏏 OPPONENT FIFTY!");
          audio.playCheer();
          pushLog("🎉 Opponent scores a brilliant Half-Century! A magnificent performance under pressure!", "info");
        }
      }
      setComputerBattingScore(nextScore);
      setComputerBattingWickets(nextWickets);
    }

    // --- GAME MODES RESOLUTIONS ---

    // 1) QUICK MATCH
    if (game.mode === 'quick') {
      if (game.innings === 1) {
        const isFirstInningOver = nextWickets >= game.maxWickets;
        const userWasBatting = game.currentRole === 'bat';

        if (userWasBatting && isOut && nextWickets === 10) {
          setGame((prev: GameState) => ({
            ...prev,
            score: nextScore,
            wickets: nextWickets,
            balls: nextBalls,
            lastPlayerNum: playerNumber,
            lastComputerNum: computerNumber,
            outOccurred: nextOutOccurred,
            statusMessage: '10th wicket lost! Challenge via DRS?'
          }));
          triggerRewardAdOrGameOver(nextScore, nextBalls, nextWickets);
          return;
        }
        
        if (isFirstInningOver) {
          const targetToDefend = nextScore + 1;

          nextStatusMessage = userWasBatting 
            ? `Innings Done! Target is ${targetToDefend}. Switch to Bowl!`
            : `Innings Done! Target to win: ${targetToDefend}. Switch to Bat!`;

          pushLog(`--- Innings 1 End. Target set: ${targetToDefend} ---`, 'info');
          
          setInningsTransition({
            show: true,
            score: nextScore,
            target: targetToDefend,
            prevRole: game.currentRole
          });

          setGame((prev: GameState) => ({
            ...prev,
            lastPlayerNum: playerNumber,
            lastComputerNum: computerNumber,
            score: 0, 
            target: targetToDefend,
            wickets: 0, 
            balls: 0, 
            innings: 2,
            currentRole: userWasBatting ? 'bowl' : 'bat', 
            outOccurred: true,
            statusMessage: nextStatusMessage
          }));
          return;
        } else {
          setGame((prev: GameState) => ({
            ...prev,
            score: nextScore,
            wickets: nextWickets,
            balls: nextBalls,
            lastPlayerNum: playerNumber,
            lastComputerNum: computerNumber,
            outOccurred: nextOutOccurred,
            statusMessage: `Current Score: ${nextScore}. Keep it up!`
          }));
        }
      } 
      else {
        const targetValue = game.target || 0;
        const userIsDefending = game.currentRole === 'bowl';

        if (userIsDefending) {
          const targetReached = nextScore >= targetValue;
          const computerOut = nextWickets >= game.maxWickets;

          if (targetReached) {
            pushLog(`🔥 Opponent reached the target of ${targetValue}. You lost!`, 'info');
            endTheMatch(false, nextScore, nextBalls, nextWickets);
          } else if (computerOut) {
            pushLog(`🏆 Outstanding defense! Opponent fell short by ${targetValue - nextScore} runs!`, 'info');
            audio.playCheer();
            endTheMatch(true, nextScore, nextBalls, nextWickets);
          } else {
            const runsNeeded = targetValue - nextScore;
            setGame((prev: GameState) => ({
              ...prev,
              score: nextScore,
              wickets: nextWickets,
              balls: nextBalls,
              lastPlayerNum: playerNumber,
              lastComputerNum: computerNumber,
              outOccurred: nextOutOccurred,
              statusMessage: `Opponent needs ${runsNeeded} runs to win.`
            }));
          }
        } else {
          const targetReached = nextScore >= targetValue;
          const userOut = nextWickets >= game.maxWickets;

          if (targetReached) {
            pushLog(`🏆 Victory! You reached the target of ${targetValue}!`, 'info');
            audio.playCheer();
            endTheMatch(true, nextScore, nextBalls, nextWickets);
          } else if (userOut) {
            setGame((prev: GameState) => ({
              ...prev,
              score: nextScore,
              wickets: nextWickets,
              balls: nextBalls,
              lastPlayerNum: playerNumber,
              lastComputerNum: computerNumber,
              outOccurred: nextOutOccurred,
              statusMessage: '10th wicket lost! Challenge via DRS?'
            }));
            triggerRewardAdOrGameOver(nextScore, nextBalls, nextWickets);
          } else {
            const runsNeeded = targetValue - nextScore;
            setGame((prev: GameState) => ({
              ...prev,
              score: nextScore,
              wickets: nextWickets,
              balls: nextBalls,
              lastPlayerNum: playerNumber,
              lastComputerNum: computerNumber,
              outOccurred: nextOutOccurred,
              statusMessage: `Need ${runsNeeded} runs in ${game.maxBalls - nextBalls} balls.`
            }));
          }
        }
      }
    }
    // 2) ENDLESS
    else if (game.mode === 'endless') {
      if (nextWickets >= game.maxWickets) {
        pushLog(`💀 Endless run ended at ${nextScore} runs!`, 'out');
        triggerRewardAdOrGameOver(nextScore, nextBalls, nextWickets);
      } else {
        setGame((prev: GameState) => ({
          ...prev,
          score: nextScore,
          wickets: nextWickets,
          balls: nextBalls,
          lastPlayerNum: playerNumber,
          lastComputerNum: computerNumber,
          outOccurred: nextOutOccurred,
          statusMessage: `Streak running: ${nextScore}! Keep it up!`
        }));

        if (nextScore > 0 && nextScore % 20 === 0) {
          audio.playCheer();
          pushLog(`🎉 Milestone! ${nextScore} runs scored!`, 'info');
        }
      }
    }
    // 3) CHASE
    else if (game.mode === 'chase') {
      const scenarioTarget = game.target || 0;
      const reached = nextScore >= scenarioTarget;
      const noMoreBalls = nextBalls >= game.maxBalls;
      const noMoreWickets = nextWickets >= game.maxWickets;

      if (reached) {
        pushLog(`🏆 Mission accomplished! Scored ${nextScore}/${nextWickets}`, 'info');
        audio.playCheer();
        endTheMatch(true, nextScore, nextBalls, nextWickets);
      } else if (noMoreWickets || noMoreBalls) {
        pushLog(`❌ Attempt failed: ${noMoreWickets ? "All wickets lost!" : "Out of balls!"}`, 'out');
        triggerRewardAdOrGameOver(nextScore, nextBalls, nextWickets);
      } else {
        setGame((prev: GameState) => ({
          ...prev,
          score: nextScore,
          wickets: nextWickets,
          balls: nextBalls,
          lastPlayerNum: playerNumber,
          lastComputerNum: computerNumber,
          outOccurred: nextOutOccurred,
          statusMessage: `Need ${scenarioTarget - nextScore} off ${game.maxBalls - nextBalls} balls.`
        }));
      }
    }
  };

  const transitionQuickMatchInnings = (finalScore: number, finalWickets: number) => {
    const targetToDefend = finalScore + 1;
    const userWasBatting = game.currentRole === 'bat';
    const nextStatusMessage = userWasBatting 
      ? `Innings Done! Target is ${targetToDefend}. Switch to Bowl!`
      : `Innings Done! Target to win: ${targetToDefend}. Switch to Bat!`;

    pushLog(`--- Innings 1 End. Target set: ${targetToDefend} ---`, 'info');
    
    setInningsTransition({
      show: true,
      score: finalScore,
      target: targetToDefend,
      prevRole: game.currentRole
    });

    setGame((prev: GameState) => ({
      ...prev,
      score: 0, 
      target: targetToDefend,
      wickets: 0, 
      balls: 0, 
      innings: 2,
      currentRole: userWasBatting ? 'bowl' : 'bat', 
      outOccurred: true,
      statusMessage: nextStatusMessage
    }));
  };

  const handleRetryMatch = () => {
    audio.playTap();
    setResultsRetryCount(prev => prev + 1);
    performMatchRestart();
  };

  const performMatchRestart = () => {
    pushLog(`🔄 Retrying Match... Let's win this time!`, 'info');
    setUserBattingScore(0);
    setComputerBattingScore(0);
    setUserBattingWickets(0);
    setComputerBattingWickets(0);
    setCombo(0);
    setRetryCount(0);

    if (game.mode === 'chase' && game.chaseScenario) {
      setGame({
        mode: 'chase',
        isPlaying: true,
        isGameOver: false,
        score: 0,
        wickets: 0,
        maxWickets: game.chaseScenario.wicketsAllowed,
        balls: 0,
        maxBalls: game.chaseScenario.ballsAllowed,
        target: game.chaseScenario.target,
        innings: 1,
        userChoice: 'bat',
        currentRole: 'bat',
        lastPlayerNum: null,
        lastComputerNum: null,
        outOccurred: false,
        statusMessage: `Need ${game.chaseScenario.target} runs off ${game.chaseScenario.ballsAllowed} balls.`,
        revivesUsed: 0,
        chaseScenario: game.chaseScenario
      });
      setActiveScreen('game');
    } else if (game.mode === 'endless') {
      setGame({
        mode: 'endless',
        isPlaying: true,
        isGameOver: false,
        score: 0,
        wickets: 0,
        maxWickets: 10,
        balls: 0,
        maxBalls: 9999,
        target: null,
        innings: 1,
        userChoice: 'bat',
        currentRole: 'bat',
        lastPlayerNum: null,
        lastComputerNum: null,
        outOccurred: false,
        statusMessage: "Play forever until 10 wickets fall!",
        revivesUsed: 0,
        chaseScenario: null
      });
      setActiveScreen('game');
    } else {
      setLobbyMode('quick');
      launchQuickMatchToss();
    }
  };

  const triggerRewardAdOrGameOver = (scoreVal: number, ballsVal: number, wicketsVal: number) => {
    if (game.mode === 'endless') {
      endTheMatch(false, scoreVal, ballsVal, wicketsVal);
      return;
    }
    
    // retryCount=0 → 1st revive free
    // retryCount=1 → 2nd revive free
    // retryCount=2 → 3rd revive free (ad-free)
    // retryCount>=3 → no more revives, end match
    if (retryCount === 0 || retryCount === 1 || retryCount === 2) {
      setShowInstantRecovery(true);
    } else {
      if (game.mode === 'quick' && game.innings === 1) {
        transitionQuickMatchInnings(scoreVal, wicketsVal);
      } else {
        endTheMatch(false, scoreVal, ballsVal, wicketsVal);
      }
    }
  };

  const executeClaimedRevive = () => {
    setShowRewardedAd(false);
    
    if (isRetryingWithAd) {
      setIsRetryingWithAd(false);
      performMatchRestart();
      return;
    }

    const newRetry = retryCount + 1;
    setRetryCount(newRetry);
    const newWickets = Math.max(0, game.wickets - 1);
    setGame((prev: GameState) => ({
      ...prev,
      wickets: newWickets,
      isGameOver: false,
      revivesUsed: prev.revivesUsed + 1,
      statusMessage: '🎯 DRS Review Cleared! Wicket returned.'
    }));
    if (game.currentRole === 'bat') {
      setUserBattingWickets(newWickets);
    } else {
      setComputerBattingWickets(newWickets);
    }
    pushLog('💖 DRS Sponsor Review! Wicket returned.', 'info');
    setPendingWicketValue(null);
  };

  const handleCancelRevive = () => {
    setShowRewardedAd(false);
    
    if (isRetryingWithAd) {
      setIsRetryingWithAd(false);
      pushLog('❌ Retry cancelled. Sponsor ad was not completed.', 'out');
      return;
    }

    pushLog('💀 All out! DRS review declined.', 'out');
    setPendingWicketValue(null);
    
    if (game.mode === 'quick' && game.innings === 1) {
      transitionQuickMatchInnings(game.score, game.wickets);
    } else {
      endTheMatch(false, game.score, game.balls, game.wickets);
    }
  };

  const endTheMatch = (won: boolean, finalScore: number, finalBalls: number, finalWickets: number) => {
    setMatchWon(won);
    setGame((prev: GameState) => ({ ...prev, isGameOver: true, isPlaying: false }));
    
    // Accumulate Stats
    const updatedStats = { ...stats };
    updatedStats.totalRuns += game.currentRole === 'bat' ? finalScore : userBattingScore;
    updatedStats.totalBalls += finalBalls;
    updatedStats.totalWicketsTaken += game.currentRole === 'bowl' ? finalWickets : 0;

    if (game.mode === 'quick') {
      updatedStats.quickMatchPlayed += 1;
      if (won) updatedStats.quickMatchWins += 1;
    } 
    else if (game.mode === 'endless') {
      if (finalScore > stats.endlessHighScore) {
        updatedStats.endlessHighScore = finalScore;
      }
    } 
    else if (game.mode === 'chase') {
      if (won && game.chaseScenario) {
        updatedStats.chaseLevelsCompleted = Math.max(updatedStats.chaseLevelsCompleted, game.chaseScenario.id);
      }
      // Populate target opponent score as scenario target - 1
      setComputerBattingScore((game.target || 1) - 1);
      setComputerBattingWickets(10);
    }

    setStats(updatedStats);

    // Show results immediately (no interstitial ads)
    const newCount = matchesPlayedCount + 1;
    setMatchesPlayedCount(newCount);
    setActiveScreen('results');
  };

  const navigateBackFromGame = () => {
    if (game.mode === 'chase') {
      setActiveScreen('lobby');
    } else {
      setActiveScreen('home');
    }
  };

  const handleGameBackPress = () => {
    audio.playTap();
    if (game.isPlaying && !game.isGameOver) {
      setShowQuitConfirm(true);
    } else {
      navigateBackFromGame();
    }
  };

  const resetAllStats = () => {
    audio.playTap();
    Alert.alert(
      "Reset All Records?",
      "This will permanently delete all your career runs, high score, and stats. This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            setStats(DEFAULT_STATS);
            try {
              await AsyncStorage.setItem('@player_stats', JSON.stringify(DEFAULT_STATS));
            } catch (e) {}
          }
        }
      ]
    );
  };

  // --- Screens Render Elements ---

  const renderBannerAd = () => null;

  const renderSplash = () => {
    return (
      <View style={styles.splashOverlay}>
        <StadiumBackground />
        {/* Outer Comic panel border frame for high-end look */}
        <View style={styles.splashBorderFrame} pointerEvents="none" />
        
        {/* 💥 Animated Diagonal Action Banner sliding from left */}
        <Animated.View style={[styles.splashActionBanner, { transform: [{ translateX: bannerTranslateX }] }]}>
          <Text style={styles.splashActionBannerText}>⚡ POW! SIXER! CRACK! ⚡</Text>
        </Animated.View>

        {/* 🚀 Center App Logo with Cinema Scale/Zoom & Fade */}
        <Animated.View style={[styles.splashContent, { opacity: introOpacity, transform: [{ scale: introScale }] }]}>
          {/* Centered Large App Logo in a premium shadowed card */}
          <View style={styles.splashLogoWrapper}>
            <Image source={AppLogo} style={styles.splashLargeLogo} resizeMode="contain" />
          </View>

          <Text style={styles.splashTitle}>CRICKHANDS</Text>
          <Text style={styles.splashSubtitle}>PREMIUM HAND CRICKET ARENA</Text>

          <View style={styles.splashLoadingContainer}>
            <Text style={styles.splashLoadingText}>CALIBRATING OPPONENT STRATEGY...</Text>
            <View style={styles.splashDotGrid}>
              <Text style={styles.splashDot}>●</Text>
              <Text style={styles.splashDot}>●</Text>
              <Text style={styles.splashDot}>●</Text>
            </View>
          </View>
        </Animated.View>
      </View>
    );
  };

  const renderHome = () => {
    const launchThemeColor = lobbyMode === 'quick' ? '#D4B775' : (lobbyMode === 'endless' ? '#C68E4F' : '#A61C2C');
    return (
      <ImageBackground 
        source={require('./src/home_stadium.png')} 
        style={styles.screenBg}
        resizeMode="cover"
      >
        <SafeAreaView style={{ flex: 1, paddingTop: statusBarHeight }}>
        <ImageBackground source={require('./src/navbar_banner.png')} style={styles.homeHeader}>
          <View style={styles.homeHeaderInner}>
            <View>
              <Text style={styles.headerTitle}>Welcome, {playerName}</Text>
              <Text style={styles.headerSubtitle}>Welcome to CricHands</Text>
            </View>
            <TouchableOpacity onPress={toggleSoundSetting} style={styles.soundToggle}>
              {settings.soundEnabled ? <Volume2 size={20} color="#D4B775" /> : <VolumeX size={20} color="#A61C2C" />}
            </TouchableOpacity>
          </View>
        </ImageBackground>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent}>
          {/* Profile Card / Stadium Tunnel */}
          <View style={styles.stadiumTunnelCard}>
            <Text style={styles.profileTitle}>🏟️ PLAYER TELEMETRY DIRECTORY</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statsCol}>
                <Text style={styles.statsValue}>{stats.quickMatchWins}/{stats.quickMatchPlayed}</Text>
                <Text style={styles.statsLabel}>QUICK DUELS</Text>
              </View>
              <View style={styles.statsCol}>
                <Text style={[styles.statsValue, { color: '#C68E4F' }]}>{stats.endlessHighScore}</Text>
                <Text style={styles.statsLabel}>ENDLESS RECORD</Text>
              </View>
              <View style={styles.statsCol}>
                <Text style={[styles.statsValue, { color: '#A61C2C' }]}>{stats.chaseLevelsCompleted}/10</Text>
                <Text style={styles.statsLabel}>CHASE CUPS</Text>
              </View>
            </View>
          </View>

          {/* Mode Selector Panel */}
          <View style={styles.lobbyPanel}>
            <Text style={styles.panelTitle}>MATCH EVENT SCHEDULE</Text>
            <View style={styles.modesContainer}>
              <View style={styles.modesRow}>
                {/* Card 1: Quick Match Square */}
                <TouchableOpacity 
                  onPress={() => {
                    audio.playTap();
                    setLobbyMode('quick');
                    launchQuickMatchToss();
                  }}
                  style={[styles.squareModeCard, { borderColor: '#D4B775' }]}
                >
                  <Image 
                    source={require('./src/quick_match.png')} 
                    style={{ width: '100%', height: 75 }} 
                    resizeMode="cover" 
                  />
                  <View style={{ padding: 8, alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                    <Text 
                      style={[styles.squareModeTitle, { color: '#D4B775', marginTop: 0 }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      QUICK MATCH
                    </Text>
                    <Text style={styles.squareModeDesc} numberOfLines={2} adjustsFontSizeToFit>
                      Classic 2-innings duel vs AI
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Card 2: Endless Marathon Square */}
                <TouchableOpacity 
                  onPress={() => {
                    audio.playTap();
                    setLobbyMode('endless');
                    startEndlessMode();
                  }}
                  style={[styles.squareModeCard, { borderColor: '#C68E4F' }]}
                >
                  <Image 
                    source={require('./src/endless_run.png')} 
                    style={{ width: '100%', height: 75 }} 
                    resizeMode="cover" 
                  />
                  <View style={{ padding: 8, alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                    <Text 
                      style={[styles.squareModeTitle, { color: '#C68E4F', marginTop: 0 }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      ENDLESS RUN
                    </Text>
                    <Text style={styles.squareModeDesc} numberOfLines={2} adjustsFontSizeToFit>
                      Bat forever until one single OUT
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Card 3: Challenge Cup Wide Featured */}
              <TouchableOpacity 
                onPress={() => {
                  audio.playTap();
                  setLobbyMode('chase');
                  setActiveScreen('lobby');
                }}
                style={[styles.wideModeCard, { borderColor: '#A61C2C' }]}
              >
                <View style={styles.wideCardContent}>
                  <Image 
                    source={require('./src/chase_cup.png')} 
                    style={{ width: 100, height: 85 }} 
                    resizeMode="cover" 
                  />
                  <View style={[styles.wideTextContainer, { padding: 12, justifyContent: 'center' }]}>
                    <Text 
                      style={[styles.wideModeTitle, { color: '#A61C2C' }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      🏆 TOURNAMENT CHALLENGE CUP
                    </Text>
                    <Text style={styles.wideModeDesc} numberOfLines={3} adjustsFontSizeToFit>
                      5 high-pressure tournament situations. Match your strategic runs against an adaptive opponent.
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* ===== DIFFICULTY SELECTOR ===== */}
          <View style={styles.difficultyCard}>
            <Text style={styles.difficultyTitle}>👤 OPPONENT DIFFICULTY MATRIX</Text>
            <Text style={styles.difficultySubtitle}>Calibrate the opponent's prediction strength</Text>
            <View style={styles.difficultyRow}>
              {(['easy', 'normal', 'hard', 'extreme'] as const).map((level) => {
                const colors: Record<string, string> = {
                  easy: '#2E7D32', normal: '#D4B775', hard: '#C68E4F', extreme: '#A61C2C'
                };
                const labels: Record<string, string> = {
                  easy: 'EASY', normal: 'NORMAL', hard: 'HARD', extreme: 'EXTREME'
                };
                const pcts: Record<string, string> = {
                  easy: '12%', normal: '36%', hard: '58%', extreme: '78%'
                };
                const isSelected = settings.difficulty === level;
                return (
                  <TouchableOpacity
                    key={level}
                    onPress={() => {
                      audio.playTap();
                      setSettings(prev => ({ ...prev, difficulty: level }));
                    }}
                    style={[
                      styles.difficultyOption,
                      isSelected && {
                        borderColor: colors[level],
                        backgroundColor: `${colors[level]}18`,
                        shadowColor: colors[level],
                        shadowOpacity: 0.4,
                        shadowRadius: 6,
                        elevation: 6,
                      }
                    ]}
                  >
                    <Text 
                      style={[styles.difficultyOptLabel, isSelected && { color: colors[level] }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {labels[level]}
                    </Text>
                    <Text 
                      style={[styles.difficultyOptPct, isSelected && { color: colors[level] }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {pcts[level]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>




          {/* Info buttons */}
          <View style={styles.footerRow}>
            <TouchableOpacity onPress={() => setActiveScreen('help')} style={[styles.footerLink, { backgroundColor: '#FFC857' }]}>
              <HelpCircle size={14} color="#000000" />
              <Text style={styles.footerLinkText}>Gesture Guide</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveScreen('stats')} style={[styles.footerLink, { backgroundColor: '#00D9FF' }]}>
              <Award size={14} color="#000000" />
              <Text style={styles.footerLinkText}>All Stats</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        {renderBannerAd()}
        </SafeAreaView>
      </ImageBackground>
    );
  };

  const renderLobbyList = () => (
    <SafeAreaView style={[styles.screenBg, { paddingTop: statusBarHeight }]}>
      <StadiumBackground />
      <ImageBackground source={require('./src/navbar_banner.png')} style={styles.homeHeader}>
        <View style={styles.homeHeaderInner}>
          <TouchableOpacity onPress={() => { audio.playTap(); setActiveScreen('home'); }} style={styles.backBtnHeader}>
            <ChevronLeft size={22} color="#FFC857" />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>CHASE MISSIONS</Text>
            <Text style={styles.headerSubtitle}>Choose a scenario below</Text>
          </View>
        </View>
      </ImageBackground>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent}>
        {CHASE_SCENARIOS.map((scen) => (
          <TouchableOpacity 
            key={scen.id}
            onPress={() => startChaseScenario(scen)}
            style={styles.scenCard}
          >
            <View style={styles.scenHeader}>
              <Text 
                style={[styles.scenTitle, { flex: 1, marginRight: 8 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {scen.title}
              </Text>
              <Text 
                style={styles.scenTarget}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Target: {scen.target}
              </Text>
            </View>
            <Text style={styles.scenStats}>
              🏏 Limit: {scen.ballsAllowed} balls • 💀 Wickets: {scen.wicketsAllowed}
            </Text>
            <Text style={styles.scenClue}>{scen.clue}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {renderBannerAd()}
    </SafeAreaView>
  );

  const renderTossModal = () => (
    <Modal visible={showToss} transparent={true} animationType="fade">
      <View style={styles.tossOverlay}>
        <ImageBackground 
          source={require('./src/home_stadium.png')} 
          style={styles.tossCard}
          imageStyle={{ borderRadius: 24 }}
          resizeMode="cover"
        >
          <View style={styles.tossCardInner}>
            <Text style={styles.tossTitle}>🏟️ VIRTUAL COIN FLIP</Text>
            <Text style={styles.tossSubtitle}>SELECT YOUR CHOICE FOR STADIUM SELECTION</Text>

            {/* VS Card Presentation */}
            <View style={styles.vsContainer}>
              <View style={styles.vsPlayerCard}>
                <Text style={styles.vsEmoji}>👤</Text>
                <Text 
                  style={styles.vsName}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {playerName.toUpperCase()}
                </Text>
              </View>
              
              <View style={styles.vsSeparatorContainer}>
                <View style={styles.vsLine} />
                <View style={styles.vsCircle}>
                  <Text style={styles.vsCircleText}>VS</Text>
                </View>
                <View style={styles.vsLine} />
              </View>

              <View style={styles.vsPlayerCard}>
                <Text style={styles.vsEmoji}>👤</Text>
                <Text 
                  style={styles.vsName}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  OPPONENT
                </Text>
              </View>
            </View>

            {tossChoice === null ? (
              <View style={{ width: '100%' }}>
                <Text style={[styles.nameInputLabel, { textAlign: 'center', marginBottom: 8, color: '#00D9FF' }]}>
                  CHOOSE YOUR SIDE
                </Text>
                <View style={styles.tossChoicesRow}>
                  <TouchableOpacity onPress={() => handleTossChoice('heads')} style={styles.tossChoiceBtn}>
                    <Text style={styles.tossChoiceText}>🌕 HEADS</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleTossChoice('tails')} style={styles.tossChoiceBtn}>
                    <Text style={styles.tossChoiceText}>🌗 TAILS</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.tossResultWrapper}>
                <Text style={styles.tossSpinner}>🪙</Text>
                <Text style={styles.tossStatusMessage}>
                  {tossResult === 'won' 
                    ? '🏆 TOSS WON! ELECT YOUR STANCE' 
                    : '👤 TOSS LOST! OPPONENT ELECTED TO ' + (tossSelectedRole === 'bat' ? 'BOWL' : 'BAT')}
                </Text>

                {tossResult === 'won' && tossSelectedRole === null ? (
                  <View style={styles.tossRoleSelectRow}>
                    <TouchableOpacity onPress={() => startQuickMatchAfterToss('bat')} style={styles.tossChoiceBtn}>
                      <Text style={styles.tossChoiceText}>🏏 BAT FIRST</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => startQuickMatchAfterToss('bowl')} style={styles.tossChoiceBtn}>
                      <Text style={styles.tossChoiceText}>🥎 BOWL FIRST</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity 
                    onPress={() => startQuickMatchAfterToss(tossSelectedRole || 'bat')}
                    style={styles.tossStartBtn}
                  >
                    <Text style={styles.tossStartBtnText}>
                      PROCEED TO ARENA ({tossSelectedRole === 'bat' ? 'BATTING' : 'BOWLING'} FIRST)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            <TouchableOpacity 
              onPress={() => {
                audio.playTap();
                setShowToss(false);
              }} 
              style={styles.tossCancelBtn}
            >
              <Text style={styles.tossCancelBtnText}>Cancel and return</Text>
            </TouchableOpacity>
          </View>
        </ImageBackground>
      </View>
    </Modal>
  );

  const renderGestureButton = (n: number) => {
    const gesture = GESTURES[n as keyof typeof GESTURES];
    // In pass-and-play: both turns use same device. Buttons enabled for whoever is holding it.
    // Disabled only during pitching animation.
    const isPlayerTurnDisabled = isPitching;
    return (
      <TouchableOpacity 
        key={n}
        disabled={isPlayerTurnDisabled}
        onPress={() => executePlayRound(n)}
        activeOpacity={0.7}
        style={[
          styles.gestureBtn, 
          isPlayerTurnDisabled && styles.disabledGestureBtn,
          game.lastPlayerNum === n && styles.activeGestureBtn
        ]}
      >
        <Text style={styles.gestureEmoji}>{gesture.emoji}</Text>
        <Text 
          style={styles.gestureLabel}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {gesture.label.toUpperCase()}
        </Text>
        <View style={styles.gestureNumberBadge}>
          <Text style={styles.gestureNumberText}>{n}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderGame = () => {
    const targetVal = game.target;
    const currentScore = game.score;
    const isBatting = game.currentRole === 'bat';
    const mood = getAIMood();
    const dynStyle = getDynamicStadiumStyle();

    return (
      <SafeAreaView style={{ 
        flex: 1, 
        backgroundColor: dynStyle.backgroundColor,
        paddingTop: statusBarHeight
      }}>
        <StadiumBackground />

        {/* Game Header with Back Button */}
        <View style={styles.gameHeader}>
          <TouchableOpacity onPress={handleGameBackPress} style={styles.gameBackBtn}>
            <ChevronLeft size={20} color="#fff" />
            <Text style={styles.gameBackBtnText}>QUIT</Text>
          </TouchableOpacity>
          <Text style={styles.gameHeaderTitle}>
            {game.mode === 'quick' ? '⚡ QUICK MATCH' : game.mode === 'endless' ? '🔥 ENDLESS MODE' : '🏆 CHASE CUP'}
          </Text>
          <View style={{ width: 65 }} />
        </View>

        <Animated.View style={[styles.gameScreenBg, { backgroundColor: 'transparent', transform: [{ translateX: shakeAnim }] }]}>
          {/* Top Scoreboard: TV Live Cricket Ribbon */}
          <View style={[styles.scoreboard, { borderColor: dynStyle.borderColor, shadowColor: dynStyle.borderColor }]}>
            <View style={styles.scoreDetails}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <View style={styles.badgeRow}>
                  <View style={[styles.inningsBadge, { backgroundColor: isBatting ? 'rgba(39, 174, 96, 0.15)' : 'rgba(230, 126, 34, 0.15)', borderColor: isBatting ? '#27AE60' : '#E67E22' }]}>
                    <Text style={[styles.inningsBadgeText, { color: isBatting ? '#27AE60' : '#E67E22' }]}>
                      🏏 {isBatting ? 'LIVE BATTING' : 'LIVE BOWLING'}
                    </Text>
                  </View>
                  <View style={styles.modeBadge}>
                    <Text style={styles.modeBadgeText}>
                      ⚡ {game.mode.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text 
                  style={{ 
                    fontSize: 11, 
                    fontWeight: '900', 
                    color: isBatting ? '#27AE60' : '#E67E22', 
                    letterSpacing: 0.5, 
                    marginBottom: 2 
                  }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  👤 {isBatting ? playerName.toUpperCase() : 'OPPONENT'}
                </Text>
                <View style={styles.scoreRow}>
                  <Text style={styles.scoreNumber}>{currentScore}</Text>
                  <Text style={styles.scoreSeparator}>/</Text>
                  <Text style={styles.wicketNumber}>{game.wickets}</Text>
                  <Text style={styles.scoreUnitText}> WKT</Text>
                </View>
              </View>
 
              <View style={styles.rightStats}>
          <Text style={styles.ballsText}>🥎 BALLS: {game.balls} ({Math.floor(game.balls / 6)}.{game.balls % 6} Ov)</Text>
                {game.mode === 'endless' ? (
                  <View style={styles.targetBadgeNone}>
                    <Text style={styles.targetTextNone}>🏆 BEST: {stats.endlessHighScore} R</Text>
                  </View>
                ) : targetVal !== null ? (
                  <View style={styles.targetBadge}>
                    <Text style={styles.targetText}>🎯 REQ: {targetVal} RUNS</Text>
                  </View>
                ) : (
                  <View style={styles.targetBadgeNone}>
                    <Text style={styles.targetTextNone}>MARATHON DUEL</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
 
          {/* Group Stadium hands and Decision box together to prevent bottom system bar overlay */}
          <View style={{ flex: 1, justifyContent: 'center', gap: IS_SMALL_SCREEN ? 4 : 12, paddingBottom: Platform.OS === 'ios' ? 12 : 6 }}>
            {/* Stadium Arena Hands & Side-Specific Scoreboards */}
            <View style={[styles.stadium, { paddingVertical: IS_SMALL_SCREEN ? 2 : 4 }]}>
            {/* PLAYER COLUMN (LEFT) */}
            <View style={[styles.stadiumCol, game.currentRole === 'bat' && styles.activeStadiumCol]}>
              <View style={styles.stadiumLabelContainer}>
                <User size={14} color="#27AE60" />
                <Text style={[styles.stadiumColTitle, { color: '#27AE60' }]}>
                  {playerName.toUpperCase()} ({isBatting ? 'BAT' : 'BOWL'})
                </Text>
              </View>
              
              {/* Side-Specific Score Display for Player */}
              <View style={[styles.sideScoreCard, { borderColor: isBatting ? '#27AE60' : 'rgba(255,255,255,0.06)' }]}>
                <Text style={styles.sideScoreLabel}>BATTING TOTAL</Text>
                <Text 
                  style={[styles.sideScoreValue, { color: '#27AE60' }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {isBatting ? game.score : userBattingScore}
                  <Text style={{ fontSize: 12, color: 'rgba(0, 0, 0, 0.4)' }}> / </Text>
                  <Text style={{ color: '#C0392B' }}>{isBatting ? game.wickets : userBattingWickets}</Text>
                  <Text style={styles.sideScoreRuns}> runs</Text>
                </Text>
                {game.innings === 2 && !isBatting && (
                  <Text style={styles.sideScoreSubText}>DEFENDING RUNS</Text>
                )}
              </View>

              <CricketHand value={game.lastPlayerNum} side="player" isActive={isBatting} />
              
              <View style={[
                styles.playedBadge,
                game.lastPlayerNum !== null && game.lastComputerNum !== null && (
                  (game.lastPlayerNum === game.lastComputerNum) 
                    ? { backgroundColor: '#FADBD8', borderColor: '#C0392B' } 
                    : { backgroundColor: '#D5F5E3', borderColor: '#27AE60' }
                )
              ]}>
                <Text style={[
                  styles.handThrowText,
                  { color: '#000000' },
                  game.lastPlayerNum !== null && game.lastComputerNum !== null && (
                    (game.lastPlayerNum === game.lastComputerNum) ? { color: '#C0392B' } : { color: '#27AE60' }
                  )
                ]}>
                  {game.lastPlayerNum === null 
                    ? 'Waiting...' 
                    : game.lastComputerNum === null 
                      ? `Throw: ${game.lastPlayerNum} (Sent)`
                      : game.lastPlayerNum === game.lastComputerNum
                        ? `💥 Throw: ${game.lastPlayerNum} (OUT!)`
                        : game.currentRole === 'bat'
                          ? `🏏 Throw: ${game.lastPlayerNum} (+${game.lastPlayerNum} R)`
                          : `🥎 Throw: ${game.lastPlayerNum} (Bowl)`}
                </Text>
              </View>
            </View>

            {/* COMPUTER COLUMN (RIGHT) */}
            <View style={[styles.stadiumCol, game.currentRole === 'bowl' && styles.activeStadiumCol]}>
              <View style={styles.stadiumLabelContainer}>
                <Cpu size={14} color="#E67E22" />
                <Text style={[styles.stadiumColTitle, { color: '#E67E22' }]}>
                  OPPONENT ({!isBatting ? 'BAT' : 'BOWL'})
                </Text>
              </View>
 
              {/* Side-Specific Score Display for Computer */}
              <View style={[styles.sideScoreCard, { borderColor: !isBatting ? '#E67E22' : 'rgba(255,255,255,0.06)' }]}>
                {game.mode === 'endless' ? (
                  <>
                    <Text style={styles.sideScoreLabel}>🏆 RECORD TO BEAT</Text>
                    <Text 
                      style={[styles.sideScoreValue, { color: '#E67E22' }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {stats.endlessHighScore}
                      <Text style={styles.sideScoreRuns}> runs</Text>
                    </Text>
                    <Text style={styles.sideScoreSubText}>SURPASS YOUR BEST</Text>
                  </>
                ) : game.mode === 'chase' ? (
                  <>
                    <Text style={styles.sideScoreLabel}>🎯 TARGET SET BY OPPONENT</Text>
                    <Text 
                      style={[styles.sideScoreValue, { color: '#E67E22' }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {targetVal !== null ? targetVal - 1 : 0}
                      <Text style={{ fontSize: 12, color: 'rgba(0, 0, 0, 0.4)' }}> / </Text>
                      <Text style={{ color: '#C0392B' }}>10</Text>
                      <Text style={styles.sideScoreRuns}> runs</Text>
                    </Text>
                    <Text style={styles.sideScoreSubText}>CHASE MATRIX ACTIVE</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.sideScoreLabel}>BATTING TOTAL</Text>
                    <Text 
                      style={[styles.sideScoreValue, { color: '#E67E22' }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {!isBatting ? game.score : computerBattingScore}
                      <Text style={{ fontSize: 12, color: 'rgba(0, 0, 0, 0.4)' }}> / </Text>
                      <Text style={{ color: '#C0392B' }}>{!isBatting ? game.wickets : computerBattingWickets}</Text>
                      <Text style={styles.sideScoreRuns}> runs</Text>
                    </Text>
                    {game.innings === 2 && isBatting && (
                      <Text style={styles.sideScoreSubText}>DEFENDING TARGET</Text>
                    )}
                  </>
                )}
              </View>

              <CricketHand value={game.lastComputerNum} side="computer" isActive={!isBatting} />

              <View style={[
                styles.playedBadge,
                game.lastPlayerNum !== null && game.lastComputerNum !== null && (
                  (game.lastPlayerNum === game.lastComputerNum)
                    ? { backgroundColor: '#FADBD8', borderColor: '#C0392B' }
                    : { backgroundColor: '#FCF3CF', borderColor: '#E67E22' }
                )
              ]}>
                <Text style={[
                  styles.handThrowText,
                  { color: '#000000' },
                  game.lastPlayerNum !== null && game.lastComputerNum !== null && (
                    (game.lastPlayerNum === game.lastComputerNum) ? { color: '#C0392B' } : { color: '#E67E22' }
                  )
                ]}>
                  {game.lastPlayerNum === null
                    ? 'Waiting...'
                    : game.lastComputerNum === null
                      ? '👤 Analyzing...'
                      : game.lastPlayerNum === game.lastComputerNum
                        ? `🧤 Throw: ${game.lastComputerNum} (WKT!)`
                        : game.currentRole === 'bat'
                          ? `🥎 Throw: ${game.lastComputerNum} (Bowl)`
                          : `🏏 Throw: ${game.lastComputerNum} (+${game.lastComputerNum} R)`}
                </Text>
              </View>
            </View>
          </View>

          {/* Large center popup message overlay */}
          {matchMessage !== null && (
            <View style={styles.matchMessageOverlay} pointerEvents="none">
              <View style={[
                styles.matchMessageCard,
                {
                  borderColor: matchMessage.includes('OUT') || matchMessage.includes('WICKET') 
                    ? '#C0392B' 
                    : (matchMessage.includes('SIX') || matchMessage.includes('FOUR') ? '#E67E22' : '#27AE60'),
                  shadowColor: matchMessage.includes('OUT') || matchMessage.includes('WICKET') 
                    ? '#C0392B' 
                    : (matchMessage.includes('SIX') || matchMessage.includes('FOUR') ? '#E67E22' : '#27AE60')
                }
              ]}>
                <Text style={[
                  styles.matchMessageText,
                  {
                    color: matchMessage.includes('OUT') || matchMessage.includes('WICKET') 
                      ? '#C0392B' 
                      : (matchMessage.includes('SIX') || matchMessage.includes('FOUR') ? '#E67E22' : '#27AE60')
                  }
                ]}>
                  {matchMessage}
                </Text>
              </View>
            </View>
          )}



          {/* Mini-Hand Gesture controls - Wrapped inside Turf cards with boundary rope styling */}
          <View style={styles.turfControls}>
            <View style={styles.turfBoundaryOutlines}>
              <Text style={styles.turfTitle}>🏏 SELECT BATTING / BOWLING DECISION BOX</Text>
              <View style={styles.digitRow}>
                {[1, 2, 3].map((n) => renderGestureButton(n))}
              </View>
              <View style={styles.digitRow}>
                {[4, 5, 6].map((n) => renderGestureButton(n))}
              </View>
            </View>
          </View>
          </View>



          {/* Innings complete modal popup */}
          {inningsTransition && (
            <Modal visible={inningsTransition.show} transparent={true} animationType="fade">
              <View style={styles.transitionOverlay}>
                <View style={styles.transitionCard}>
                  <Text style={styles.transitionTitle}>🏟️ INNINGS COMPLETED</Text>
                  <Text style={styles.transitionBody}>
                    {inningsTransition.prevRole === 'bat' 
                      ? `🏏 Innings 1 concluded! ${playerName} posted a total of ${inningsTransition.score} runs.` 
                      : `🥎 Innings 1 concluded! Restricted opponent to ${inningsTransition.score} runs.`}
                  </Text>
                  <Text style={styles.transitionTarget}>TARGET TO WIN: {inningsTransition.target} RUNS</Text>

                  <TouchableOpacity 
                    onPress={() => setInningsTransition(null)}
                    style={styles.transitionBtn}
                  >
                    <Text style={styles.transitionBtnText}>COMMENCE INNINGS 2</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
          )}

          {/* Absolute Red Flash Wicket Overlay */}
          <Animated.View 
            style={[
              styles.redFlashOverlay, 
              { opacity: flashAnim }
            ]} 
            pointerEvents="none" 
          />
        </Animated.View>
      </SafeAreaView>
    );
  };

  const renderResults = () => {
    const strikeRate = game.balls > 0 ? ((userBattingScore / game.balls) * 100).toFixed(1) : '0.0';
    const crowdSatisfaction = Math.min(99, Math.round(45 + (matchWon ? 30 : 0) + (userBattingScore > 20 ? 15 : userBattingScore * 0.5) + (hitStreak * 4)));

    const handleResultsBack = () => {
      audio.playTap();
      if (game.mode === 'chase') {
        setActiveScreen('lobby');
      } else {
        setActiveScreen('home');
      }
    };

    return (
      <SafeAreaView style={[styles.screenBg, { paddingTop: statusBarHeight }]}>
        <StadiumBackground />
        {/* Results Header with Back Button */}
        <ImageBackground source={require('./src/navbar_banner.png')} style={styles.homeHeader}>
          <View style={styles.homeHeaderInner}>
            <TouchableOpacity onPress={handleResultsBack} style={styles.backBtnHeader}>
              <ChevronLeft size={22} color="#FFC857" />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.headerTitle}>MATCH SUMMATION</Text>
              <Text style={styles.headerSubtitle}>Post-Match Presentation Ceremony</Text>
            </View>
          </View>
        </ImageBackground>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.resultsScrollContent}>
          <Text style={styles.resultsEmoji}>{matchWon ? '🏆' : '🏟️'}</Text>
          <Text style={styles.resultsTitle}>
            {matchWon ? 'MATCH PRESENTATION CEREMONY' : 'POST-MATCH DISCUSSION'}
          </Text>
          <Text style={styles.resultsSubtitle}>
            {matchWon 
              ? `🏆 VICTORY! ${playerName.toUpperCase()} OUT-PLAYED THE OPPONENT` 
              : '💀 OPPONENT CONCEDED OUT-DECISION'}
          </Text>

          {/* Golden Spotlight Trophy */}
          <View style={[styles.spotlightTrophyContainer, matchWon ? styles.glowingGoldBorder : styles.glowingRedBorder]}>
            <View style={styles.trophyInnerSpotlight}>
              <Trophy size={48} color={matchWon ? '#C68E4F' : '#A61C2C'} />
            </View>
          </View>

          {/* Highlights Telemetry Stats Card */}
          <View style={styles.resultsCard}>
            <Text style={styles.resultsCardTitle}>📊 STADIUM PERFORMANCE OVERLAYS</Text>
            
            <View style={styles.resultsRow}>
              <Text style={styles.resultsLabel}>Your Innings Score</Text>
              <Text style={[styles.resultsVal, { color: '#10B981' }]}>
                {userBattingScore}
                <Text style={{ color: 'rgba(255,255,255,0.4)', fontWeight: 'normal' }}> / </Text>
                <Text style={{ color: '#A61C2C' }}>{userBattingWickets}</Text>
                <Text style={{ fontSize: 11, fontWeight: 'normal', color: 'rgba(255,255,255,0.5)' }}> runs</Text>
              </Text>
            </View>
            {game.mode === 'endless' ? (
              <View style={styles.resultsRow}>
                <Text style={styles.resultsLabel}>🏆 Your Endless High Record</Text>
                <Text style={[styles.resultsVal, { color: '#F59E0B' }]}>
                  {stats.endlessHighScore}
                  <Text style={{ fontSize: 11, fontWeight: 'normal', color: 'rgba(255,255,255,0.5)' }}> runs</Text>
                </Text>
              </View>
            ) : (
              <View style={styles.resultsRow}>
                <Text style={styles.resultsLabel}>{game.mode === 'chase' ? '🎯 Target Set by Opponent' : 'Opponent Innings Score'}</Text>
                <Text style={[styles.resultsVal, { color: '#F59E0B' }]}>
                  {computerBattingScore}
                  <Text style={{ color: 'rgba(255,255,255,0.4)', fontWeight: 'normal' }}> / </Text>
                  <Text style={{ color: '#A61C2C' }}>{computerBattingWickets}</Text>
                  <Text style={{ fontSize: 11, fontWeight: 'normal', color: 'rgba(255,255,255,0.5)' }}> runs</Text>
                </Text>
              </View>
            )}
            <View style={styles.resultsRow}>
              <Text style={styles.resultsLabel}>Overs Processed</Text>
              <Text style={styles.resultsVal}>{Math.floor(game.balls / 6)}.{game.balls % 6} overs</Text>
            </View>
            <View style={styles.resultsRow}>
              <Text style={styles.resultsLabel}>Strike Rate Index</Text>
              <Text style={[styles.resultsVal, { color: '#D4B775' }]}>{strikeRate}%</Text>
            </View>
            <View style={styles.resultsRow}>
              <Text style={styles.resultsLabel}>Crowd Telemetry Rating</Text>
              <Text style={[styles.resultsVal, { color: '#C68E4F' }]}>🔥 {crowdSatisfaction}% Approval</Text>
            </View>
          </View>

          {!matchWon && (
            <TouchableOpacity 
              onPress={handleRetryMatch}
              style={[styles.resultsBtn, { backgroundColor: '#E67E22', borderColor: '#000000', borderWidth: 2.5, marginBottom: 12 }]}
              activeOpacity={0.8}
            >
              <Text style={[styles.resultsBtnText, { color: '#FFFFFF' }]}>
                🔥 RETRY MATCH
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity 
            onPress={() => setActiveScreen('home')}
            style={styles.resultsBtn}
          >
            <Text style={styles.resultsBtnText}>RETURN TO LOBBY TUNNEL</Text>
          </TouchableOpacity>
        </ScrollView>
        {renderBannerAd()}
      </SafeAreaView>
    );
  };

  const renderHelp = () => (
    <SafeAreaView style={[styles.screenBg, { paddingTop: statusBarHeight }]}>
      <StadiumBackground />
      <ImageBackground source={require('./src/navbar_banner.png')} style={styles.homeHeader}>
        <View style={styles.homeHeaderInner}>
          <TouchableOpacity onPress={() => { audio.playTap(); setActiveScreen('home'); }} style={styles.backBtnHeader}>
            <ChevronLeft size={22} color="#FFC857" />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>CRICKET CODES</Text>
            <Text style={styles.headerSubtitle}>Hand Sign Stance Guide</Text>
          </View>
        </View>
      </ImageBackground>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent}>
        <View style={styles.helpCard}>
          <Text style={styles.helpItemTitle}>👍 1 - Single Strike</Text>
          <Text style={styles.helpItemDesc}>Steady defensive run. Safest choice when building base scores.</Text>
        </View>
        <View style={styles.helpCard}>
          <Text style={styles.helpItemTitle}>✌️ 2 - Double Run</Text>
          <Text style={styles.helpItemDesc}>Quick double gap finding. Keeps scoreboard running.</Text>
        </View>
        <View style={styles.helpCard}>
          <Text style={styles.helpItemTitle}>🤟 3 - Triple Sweep</Text>
          <Text style={styles.helpItemDesc}>Bold sweeping run. Risky but highly valuable.</Text>
        </View>
        <View style={styles.helpCard}>
          <Text style={styles.helpItemTitle}>🍀 4 - Boundary Four</Text>
          <Text style={styles.helpItemDesc}>Cover drive border shot! Smashes runs through limits.</Text>
        </View>
        <View style={styles.helpCard}>
          <Text style={styles.helpItemTitle}>✋ 5 - Five Strike</Text>
          <Text style={styles.helpItemDesc}>Elite striking sweep. Rarely expected by AI.</Text>
        </View>
        <View style={styles.helpCard}>
          <Text style={styles.helpItemTitle}>👊 6 - Sizzling Sixer</Text>
          <Text style={styles.helpItemDesc}>Monster six over stadium roof! Extremely risky but turns outcomes.</Text>
        </View>
      </ScrollView>
      {renderBannerAd()}
    </SafeAreaView>
  );

  const renderStats = () => (
    <ImageBackground 
      source={require('./src/home_stadium.png')} 
      style={styles.screenBg}
      resizeMode="cover"
    >
      <SafeAreaView style={{ flex: 1, paddingTop: statusBarHeight }}>
        <ImageBackground source={require('./src/navbar_banner.png')} style={styles.homeHeader}>
          <View style={styles.homeHeaderInner}>
            <TouchableOpacity onPress={() => { audio.playTap(); setActiveScreen('home'); }} style={styles.backBtnHeader}>
              <ChevronLeft size={22} color="#C68E4F" />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.headerTitle}>PLAYER RECORD</Text>
              <Text style={styles.headerSubtitle}>Accumulated career statistics</Text>
            </View>
          </View>
        </ImageBackground>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent}>
          <View style={styles.statsPanelCard}>
            <Text style={styles.statsPanelTitle}>CAREER TOTALS</Text>
            <View style={styles.statsPanelRow}>
              <Text style={styles.statsPanelLabel}>Total Runs Scored</Text>
              <Text style={styles.statsPanelVal}>{stats.totalRuns}</Text>
            </View>
            <View style={styles.statsPanelRow}>
              <Text style={styles.statsPanelLabel}>Total Balls Played</Text>
              <Text style={styles.statsPanelVal}>{stats.totalBalls}</Text>
            </View>
            <View style={styles.statsPanelRow}>
              <Text style={styles.statsPanelLabel}>Wickets Taken</Text>
              <Text style={styles.statsPanelVal}>{stats.totalWicketsTaken}</Text>
            </View>
            <View style={styles.statsPanelRow}>
              <Text style={styles.statsPanelLabel}>Endless High Streak</Text>
              <Text style={styles.statsPanelVal}>{stats.endlessHighScore}</Text>
            </View>
            <View style={styles.statsPanelRow}>
              <Text style={styles.statsPanelLabel}>Chase Scenarios Completed</Text>
              <Text style={styles.statsPanelVal}>{stats.chaseLevelsCompleted}/10</Text>
            </View>
          </View>

          <TouchableOpacity onPress={resetAllStats} style={styles.resetBtn}>
            <Text style={styles.resetBtnText}>RESET ALL RECORDS</Text>
          </TouchableOpacity>
        </ScrollView>
        {renderBannerAd()}
      </SafeAreaView>
    </ImageBackground>
  );

  // --- Master Router Navigation Render ---

  if (showSplash) return renderSplash();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent={true} />
      {activeScreen === 'home' && renderHome()}
      {activeScreen === 'lobby' && renderLobbyList()}
      {activeScreen === 'game' && renderGame()}
      {activeScreen === 'results' && renderResults()}
      {activeScreen === 'help' && renderHelp()}
      {activeScreen === 'stats' && renderStats()}
      {renderTossModal()}

      {showNamePrompt && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 9999, elevation: 9999 }]}>
          <View style={styles.tossOverlay}>
            <ImageBackground 
              source={require('./src/home_stadium.png')} 
              style={styles.tossCard}
              imageStyle={{ borderRadius: 24 }}
              resizeMode="cover"
            >
              <View style={styles.tossCardInner}>
                <Text style={{ fontSize: 32, marginBottom: 12 }}>🏏</Text>
                <Text style={styles.tossTitle}>WELCOME TO CRICHANDS</Text>
                <Text style={[styles.tossSubtitle, { marginBottom: 16, color: '#CCCCCC' }]}>ENTER YOUR NAME TO ACCESS THE STADIUM</Text>
                
                <TextInput
                  style={{
                    width: '100%',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderColor: '#00D9FF',
                    borderWidth: 2,
                    borderRadius: 12,
                    padding: 12,
                    fontSize: 16,
                    fontWeight: 'bold',
                    color: '#FFFFFF',
                    textAlign: 'center',
                    marginBottom: 20,
                  }}
                  placeholder="Your Name (e.g. Santosh)"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  value={inputName}
                  onChangeText={setInputName}
                  maxLength={15}
                  autoFocus={true}
                />

                <TouchableOpacity 
                  onPress={() => {
                    if (inputName.trim()) {
                      handleSaveName(inputName.trim());
                    }
                  }}
                  style={{
                    width: '100%',
                    backgroundColor: '#D4B775',
                    borderColor: '#FFFFFF',
                    borderWidth: 2,
                    borderRadius: 16,
                    paddingVertical: 12,
                    alignItems: 'center',
                    shadowColor: '#000000',
                    shadowOffset: { width: 2, height: 2 },
                    shadowOpacity: 1,
                    shadowRadius: 0,
                  }}
                >
                  <Text style={{ fontWeight: '900', color: '#000000', fontSize: 14, letterSpacing: 1 }}>
                    ENTER ARENA
                  </Text>
                </TouchableOpacity>
              </View>
            </ImageBackground>
          </View>
        </View>
      )}

      {showRewardedAd && (
        <RewardedAdModal 
          onComplete={executeClaimedRevive}
          onCancel={handleCancelRevive}
        />
      )}

      {showAppOpenAd && (
        <AppOpenAdModal 
          onClose={() => setShowAppOpenAd(false)}
        />
      )}

      {/* Instant Recovery Modal — 1st & 2nd revive (free, no ad) */}
      <Modal visible={showInstantRecovery} transparent={true} animationType="slide">
        <View style={styles.tossOverlay}>
          <ImageBackground 
            source={require('./src/home_stadium.png')} 
            style={styles.tossCard}
            imageStyle={{ borderRadius: 24 }}
            resizeMode="cover"
          >
            <View style={styles.tossCardInner}>
              <Text style={styles.tossTitle}>⚡ LAST WICKET ALERT!</Text>
              <Text style={[styles.tossSubtitle, { color: '#27AE60', marginBottom: 12 }]}>
                {retryCount === 0 ? 'FREE RECOVERY (1st of 3 Free)' : retryCount === 1 ? 'FREE RECOVERY (2nd of 3 Free)' : 'FREE RECOVERY (3rd of 3 Free)'}
              </Text>
              <View style={styles.recoveryIconRow}>
                <Text style={{ fontSize: 48 }}>🏏</Text>
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: 13, textAlign: 'center', marginVertical: 8, lineHeight: 20, fontWeight: '700' }}>
                {retryCount === 0 ? (
                  <>
                    You lost your 10th wicket! Claim your{' '}
                    <Text style={{ color: '#27AE60', fontWeight: '900' }}>1st FREE recovery</Text> — no ad required. You still have 2 more free recoveries remaining!
                  </>
                ) : retryCount === 1 ? (
                  <>
                    You lost your 10th wicket! Claim your{' '}
                    <Text style={{ color: '#27AE60', fontWeight: '900' }}>2nd FREE recovery</Text> — no ad required. You still have 1 more free recovery remaining!
                  </>
                ) : (
                  <>
                    You lost your 10th wicket! Claim your{' '}
                    <Text style={{ color: '#27AE60', fontWeight: '900' }}>3rd and final FREE recovery</Text> — no ad required. Your next OUT will conclude the innings.
                  </>
                )}
              </Text>
              <TouchableOpacity
                onPress={handleInstantRecovery}
                style={[styles.tossStartBtn, { backgroundColor: '#27AE60', borderColor: '#FFFFFF', borderWidth: 2, marginTop: 16 }]}
              >
                <Text style={[styles.tossStartBtnText, { color: '#FFFFFF' }]}>⚡ CLAIM FREE RECOVERY</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setShowInstantRecovery(false);
                  if (game.mode === 'quick' && game.innings === 1) {
                    transitionQuickMatchInnings(game.score, game.wickets);
                  } else {
                    endTheMatch(false, game.score, game.balls, game.wickets);
                  }
                }}
                style={styles.tossCancelBtn}
              >
                <Text style={styles.tossCancelBtnText}>Accept Defeat — End Match</Text>
              </TouchableOpacity>
            </View>
          </ImageBackground>
        </View>
      </Modal>

      {/* Quit Game Confirmation Modal */}
      <Modal visible={showQuitConfirm} transparent={true} animationType="fade">
        <View style={styles.tossOverlay}>
          <ImageBackground 
            source={require('./src/home_stadium.png')} 
            style={styles.tossCard}
            imageStyle={{ borderRadius: 24 }}
            resizeMode="cover"
          >
            <View style={styles.tossCardInner}>
              <Text style={styles.tossTitle}>🏃 ABANDON MATCH?</Text>
              <Text style={[styles.tossSubtitle, { color: '#FF4A4A', marginBottom: 12 }]}>ARE YOU SURE YOU WANT TO QUIT?</Text>
              <View style={styles.recoveryIconRow}>
                <Text style={{ fontSize: 48 }}>🏟️</Text>
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: 13, textAlign: 'center', marginVertical: 8, lineHeight: 20, fontWeight: '700' }}>
                Your active game progress will be lost and stats for this match will not be recorded.
              </Text>
              <TouchableOpacity
                onPress={() => {
                  audio.playTap();
                  setShowQuitConfirm(false);
                  navigateBackFromGame();
                }}
                style={[styles.tossStartBtn, { backgroundColor: '#C0392B', borderColor: '#FFFFFF', borderWidth: 2, marginTop: 16 }]}
              >
                <Text style={[styles.tossStartBtnText, { color: '#FFFFFF' }]}>🚪 YES, ABANDON MATCH</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  audio.playTap();
                  setShowQuitConfirm(false);
                }}
                style={[styles.tossStartBtn, { backgroundColor: '#27AE60', borderColor: '#FFFFFF', borderWidth: 2, marginTop: 12 }]}
              >
                <Text style={[styles.tossStartBtnText, { color: '#FFFFFF' }]}>🏏 NO, KEEP PLAYING</Text>
              </TouchableOpacity>
            </View>
          </ImageBackground>
        </View>
      </Modal>



      {/* Interstitial Ad — Full screen, shown every 2 matches */}
      <Modal visible={showInterstitialAd} transparent={false} animationType="slide">
        <View style={styles.interstitialOverlay}>
          <View style={styles.interstitialHeader}>
            <View style={styles.interstitialAdBadge}>
              <Text style={styles.interstitialAdBadgeText}>ADVERTISEMENT</Text>
            </View>
          </View>

          <View style={styles.interstitialContent}>
            <Text style={styles.interstitialEmoji}>🏟️</Text>
            <Text style={styles.interstitialTitle}>CRICHANDS ARENA</Text>
            <Text style={styles.interstitialSubtitle}>PREMIUM SPONSOR SPOTLIGHT</Text>

              <View style={styles.interstitialCard}>
                <Text style={styles.interstitialCardTitle}>🌟 GO PREMIUM</Text>
                <Text style={styles.interstitialCardBody}>
                  Remove all ads, unlock all 10 Chase Cup scenarios, exclusive hand skins, and an ad-free competitive arena experience.
                </Text>
                <View style={styles.interstitialFeatureRow}>
                  <Text style={styles.interstitialFeature}>✅ Zero Ads</Text>
                  <Text style={styles.interstitialFeature}>✅ All 10 Cups</Text>
                  <Text style={styles.interstitialFeature}>✅ Premium Skins</Text>
                </View>
              </View>
          </View>

          <View style={styles.interstitialFooter}>
            <TouchableOpacity
              style={styles.interstitialSkipBtn}
              onPress={() => {
                setShowInterstitialAd(false);
                setActiveScreen('results');
              }}
            >
              <Text style={styles.interstitialSkipText}>SKIP AD — CONTINUE TO RESULTS</Text>
            </TouchableOpacity>
            <Text style={styles.interstitialDisclaimer}>Advertisement • Closes on tap</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E5E3A', // turf green root
  },
  bgOutfieldContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bgOutfieldRing1: {
    position: 'absolute',
    width: '90%',
    aspectRatio: 1,
    borderRadius: 999,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  bgOutfieldRing2: {
    position: 'absolute',
    width: '65%',
    aspectRatio: 1,
    borderRadius: 999,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  bgPitchOutline: {
    position: 'absolute',
    width: 70,
    height: 160,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1.5,
    borderRadius: 4,
    borderStyle: 'solid',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  bgBowlingCreaseTop: {
    width: 40,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  bgBowlingCreaseBottom: {
    width: 40,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  tunnelBatsmanImage: {
    width: 44,
    height: 44,
  },
  // ===== BANNER AD =====
  bannerAdContainer: {
    backgroundColor: '#F4E0A5', // flat sandy crease beige
    borderTopWidth: 3,
    borderTopColor: '#000000', // thick comic outline
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  bannerAdInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerAdBadge: {
    backgroundColor: '#C0392B', // flat leather ball red
    borderColor: '#000000',
    borderWidth: 2,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  bannerAdBadgeText: {
    color: '#FFFFFF', // high contrast white
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  bannerAdText: {
    flex: 1,
    color: '#000000', // comic ink black text
    fontSize: 11,
    fontWeight: '800',
  },
  bannerAdCta: {
    backgroundColor: '#E67E22', // willow wood gold
    borderColor: '#000000',
    borderWidth: 2,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  bannerAdCtaText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  // ===== INTERSTITIAL AD =====
  interstitialOverlay: {
    flex: 1,
    backgroundColor: '#27AE60', // vibrant comic turf green
    justifyContent: 'space-between',
    padding: 24,
  },
  interstitialHeader: {
    alignItems: 'center',
    paddingTop: 40,
  },
  interstitialAdBadge: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  interstitialAdBadgeText: {
    color: '#000000',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
  },
  interstitialContent: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  interstitialEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  interstitialTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 2,
    textShadowColor: '#000000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 0, // comic block outline shadow style
  },
  interstitialSubtitle: {
    fontSize: 10,
    color: '#F4E0A5', // sand gold
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 4,
    marginBottom: 28,
  },
  interstitialCard: {
    backgroundColor: '#FFFFFF', // paper white card
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 24,
    padding: 22,
    width: '100%',
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  interstitialCardTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  interstitialCardBody: {
    fontSize: 12,
    color: '#222222',
    lineHeight: 18,
    marginBottom: 16,
  },
  interstitialFeatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  interstitialFeature: {
    fontSize: 11,
    color: '#27AE60',
    fontWeight: '900',
  },
  interstitialFooter: {
    alignItems: 'center',
    paddingBottom: 24,
    gap: 12,
  },
  interstitialSkipBtn: {
    backgroundColor: '#E67E22', // willow wood gold
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 30,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  interstitialSkipText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  interstitialDisclaimer: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 9,
    letterSpacing: 0.5,
  },
  // ===== INSTANT RECOVERY =====
  recoveryIconRow: {
    alignItems: 'center',
    marginVertical: 12,
  },

  splashLogoWrapper: {
    width: 140,
    height: 140,
    borderRadius: 28,
    backgroundColor: '#FFFFFF', // Paper white card
    borderColor: '#000000',
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  splashLargeLogo: {
    width: '90%',
    height: '90%',
  },
  splashOverlay: {
    flex: 1,
    backgroundColor: '#0F172A', // Match native splash screen color to avoid blank/green flashes
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashBorderFrame: {
    position: 'absolute',
    top: 12,
    bottom: 12,
    left: 12,
    right: 12,
    borderWidth: 6,
    borderColor: '#000000',
    borderRadius: 28,
  },
  splashActionBanner: {
    position: 'absolute',
    top: '18%',
    backgroundColor: '#C0392B', // flat cherry red
    borderColor: '#000000',
    borderWidth: 3.5,
    paddingVertical: 10,
    paddingHorizontal: 40,
    transform: [{ rotate: '-8deg' }],
    shadowColor: '#000000',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    zIndex: 5,
  },
  splashActionBannerText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2,
  },
  splashContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashEmblemCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#F4E0A5', // flat sandy crease beige
    borderColor: '#000000',
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  splashEmblemEmoji: {
    fontSize: 44,
    position: 'absolute',
    top: 16,
  },
  splashEmblemBatCross: {
    position: 'absolute',
    bottom: 12,
    transform: [{ rotate: '-18deg' }],
  },
  splashEmblemBatEmoji: {
    fontSize: 38,
  },
  splashTitle: {
    fontSize: 38,
    fontWeight: '900',
    color: '#FFFFFF', // high contrast white
    letterSpacing: 3,
    textShadowColor: '#000000',
    textShadowOffset: { width: 4, height: 4 },
    textShadowRadius: 0,
    textAlign: 'center',
  },
  splashSubtitle: {
    fontSize: 10.5,
    color: '#F4E0A5', // sandy crease beige
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 6,
    textAlign: 'center',
  },
  splashLoadingContainer: {
    alignItems: 'center',
    marginTop: 48,
    gap: 8,
  },
  splashLoadingText: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 1.5,
    fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
  },
  splashDotGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  splashDot: {
    fontSize: 12,
    color: '#E67E22', // willow wood gold
    fontWeight: '900',
  },
  tunnelContainer: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 28,
    position: 'relative',
  },
  tunnelRing: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 5,
  },
  tunnelBatsmanContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  tunnelBatsmanBubble: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF', // Paper white bubble
    borderColor: '#000000',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  tunnelBatsmanText: {
    fontSize: 32,
  },
  screenBg: {
    flex: 1,
    backgroundColor: '#27AE60', // vibrant comic turf grass green
  },
  gameScreenBg: {
    flex: 1,
    justifyContent: 'space-between',
  },
  homeFloodlightLeft: {
    position: 'absolute',
    top: -150,
    left: -150,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: 'rgba(244, 224, 165, 0.08)',
    opacity: 0.8,
    zIndex: -1,
  },
  homeFloodlightRight: {
    position: 'absolute',
    top: -150,
    right: -150,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: 'rgba(39, 174, 96, 0.12)',
    opacity: 0.8,
    zIndex: -1,
  },
  homeHeader: {
    borderBottomWidth: 3,
    borderBottomColor: '#000000',
    backgroundColor: '#0F172A', // Fallback color
    overflow: 'hidden',
  },
  homeHeaderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.45)', // Premium dark cinematic overlay for absolute text contrast!
    width: '100%',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF', // high contrast white
    letterSpacing: 1.5,
    textShadowColor: '#000000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 0,
  },
  headerSubtitle: {
    fontSize: 9,
    color: '#FFC857', // premium high-contrast neon gold
    marginTop: 3,
    fontWeight: '900', // extra bold
    letterSpacing: 1,
    textShadowColor: '#000000',
    textShadowOffset: { width: 1.5, height: 1.5 },
    textShadowRadius: 0,
  },
  soundToggle: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 2,
    borderRadius: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    flexGrow: 1,
  },
  stadiumTunnelCard: {
    backgroundColor: '#F4E0A5', // flat sandy crease beige pitch ground
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  profileTitle: {
    fontSize: 9.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsCol: {
    alignItems: 'center',
    width: '30%',
  },
  statsValue: {
    fontSize: 17,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 0.5,
  },
  statsLabel: {
    fontSize: 8,
    color: '#444444',
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '900',
  },
  lobbyPanel: {
    gap: 12,
  },
  panelTitle: {
    fontSize: 9.5,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 6,
    textShadowColor: '#000000',
    textShadowOffset: { width: 1.5, height: 1.5 },
    textShadowRadius: 0,
  },
  modesContainer: {
    gap: 12,
  },
  modesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  squareModeCard: {
    flex: 1,
    height: 155, // Taller to perfectly fit the image header + text below
    backgroundColor: '#FFFFFF', // Paper white for mode cards!
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 20,
    padding: 0, // Set to 0 so the image fits exactly flush
    overflow: 'hidden', // Clips the image to match the rounded card corners
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  squareModeIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#000000',
  },
  wideIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#000000',
  },
  squareModeTitle: {
    fontSize: 11,
    fontWeight: '900',
    marginTop: 6,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  squareModeDesc: {
    fontSize: 8.5,
    color: '#555555',
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  wideModeCard: {
    backgroundColor: '#FFFFFF', // Paper white
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 20,
    padding: 0, // Set to 0 so the image fits flush
    overflow: 'hidden', // Clips the image to match the rounded card corners
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  wideCardContent: {
    flexDirection: 'row',
    alignItems: 'stretch', // Stretches the image to fill card height
    gap: 0,
  },
  wideTextContainer: {
    flex: 1,
  },
  wideModeTitle: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  wideModeDesc: {
    fontSize: 9.5,
    color: '#555555',
    fontWeight: '700',
    marginTop: 3,
    lineHeight: 13,
  },
  difficultyCard: {
    backgroundColor: '#FFFFFF', // paper white card
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 20,
    padding: 18,
    marginTop: 20,
    marginBottom: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  difficultyTitle: {
    fontSize: 9.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  difficultySubtitle: {
    fontSize: 10,
    color: '#555555',
    marginBottom: 14,
    fontWeight: 'bold',
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyOption: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#F4E0A5', // sand beige options
  },
  difficultyOptLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 0.5,
  },
  difficultyOptPct: {
    fontSize: 11,
    fontWeight: '900',
    color: '#000000',
    marginTop: 3,
  },
  // ===== HIGH PRESSURE BANNER =====
  highPressureBanner: {
    backgroundColor: 'rgba(166, 28, 44, 0.12)',
    borderColor: '#A61C2C',
    borderWidth: 2,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginTop: 6,
    alignItems: 'center',
  },
  highPressureText: {
    color: '#A61C2C',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },

  launchBtn: {
    marginTop: 32,
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#000000',
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 10,
  },
  launchBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 0.5,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 30,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#000000',
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  footerLinkText: {
    fontSize: 11,
    color: '#000000',
    fontWeight: '900',
    marginLeft: 6,
    letterSpacing: 0.5,
  },
  scenCard: {
    backgroundColor: '#FFFFFF', // Paper white scenarios card
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  scenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  scenTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#000000',
  },
  scenTarget: {
    fontSize: 12,
    color: '#E67E22', // bat wood gold
    fontWeight: '900',
  },
  scenStats: {
    fontSize: 10,
    color: '#F39C12', // sand gold
    fontWeight: '900',
    marginBottom: 10,
  },
  scenClue: {
    fontSize: 10.5,
    color: '#444444',
    lineHeight: 14,
    fontWeight: 'bold',
  },
  tossOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)', // Elegant semi-transparent backdrop overlay
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  tossCard: {
    width: '100%',
    maxWidth: 325,
    borderColor: '#D4B775',
    borderWidth: 3,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  tossCardInner: {
    width: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.88)', // premium glassmorphic slide backdrop
    padding: 22,
    alignItems: 'center',
  },
  tossTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#D4B775',
    letterSpacing: 1.5,
  },
  tossSubtitle: {
    fontSize: 9,
    color: '#CCCCCC',
    marginTop: 4,
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: 'bold',
  },
  vsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 18,
    marginVertical: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.15)',
  },
  vsPlayerCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)', // premium translucent dark card
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  vsEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  vsName: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  vsSub: {
    fontSize: 8,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: 'bold',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  vsSeparatorContainer: {
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsLine: {
    width: 2,
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)', // flat light line
  },
  vsCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#D4B775', // gold match VS circle
    borderColor: '#000000',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  vsCircleText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  tossChoicesRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  tossChoiceBtn: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: '#00D9FF',
    borderWidth: 2,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tossChoiceText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  tossResultWrapper: {
    alignItems: 'center',
    width: '100%',
  },
  tossSpinner: {
    fontSize: 48,
    marginBottom: 16,
  },
  tossStatusMessage: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 24,
    textAlign: 'center',
  },
  tossRoleSelectRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  tossStartBtn: {
    width: '100%',
    paddingVertical: 14,
    backgroundColor: '#D4B775', // Premium gold proceed btn
    borderColor: '#FFFFFF',
    borderWidth: 2,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tossStartBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0F172A',
  },
  tossCancelBtn: {
    marginTop: 20,
  },
  tossCancelBtnText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '900',
    textDecorationLine: 'underline',
  },
  scoreboard: {
    backgroundColor: '#FFFFFF', // Flat comic paper-white scoreboard!
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 20,
    marginHorizontal: 12,
    marginTop: IS_SMALL_SCREEN ? 4 : 8,
    paddingTop: IS_SMALL_SCREEN ? 6 : 12,
    paddingBottom: IS_SMALL_SCREEN ? 6 : 12,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    zIndex: 10,
  },
  scoreDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  inningsBadge: {
    backgroundColor: '#F4E0A5', // Sandy crease beige
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#000000',
  },
  inningsBadgeText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 0.5,
  },
  modeBadge: {
    backgroundColor: '#E67E22', // Willow wood gold
    borderColor: '#000000',
    borderWidth: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  modeBadgeText: {
    fontSize: 8,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  scoreNumber: {
    fontSize: IS_SMALL_SCREEN ? 32 : 44,
    fontWeight: '900',
    color: '#000000', // flat ink color
    lineHeight: IS_SMALL_SCREEN ? 36 : 48,
    fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
  },
  scoreSeparator: {
    fontSize: IS_SMALL_SCREEN ? 20 : 28,
    fontWeight: '900',
    color: '#000000',
    marginHorizontal: 4,
    lineHeight: IS_SMALL_SCREEN ? 36 : 48,
    fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
  },
  wicketNumber: {
    fontSize: IS_SMALL_SCREEN ? 32 : 44,
    fontWeight: '900',
    color: '#C0392B', // flat leather cherry red
    lineHeight: IS_SMALL_SCREEN ? 36 : 48,
    fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
  },
  scoreUnitText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#C0392B',
    lineHeight: IS_SMALL_SCREEN ? 34 : 44,
    marginLeft: 2,
    letterSpacing: 0.5,
    fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
  },
  rightStats: {
    alignItems: 'flex-end',
    gap: 6,
  },
  ballsText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#000000',
  },
  targetBadge: {
    backgroundColor: '#C0392B', // Leather Cherry Red
    borderColor: '#000000',
    borderWidth: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  targetText: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  targetBadgeNone: {
    backgroundColor: '#F39C12', // Sand gold
    borderColor: '#000000',
    borderWidth: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  targetTextNone: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  statusBox: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 2,
    marginHorizontal: 16,
    marginTop: IS_SMALL_SCREEN ? 4 : 6,
    paddingVertical: IS_SMALL_SCREEN ? 3 : 5,
    paddingHorizontal: 10,
    borderRadius: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  statusBoxText: {
    fontSize: 10,
    color: '#000000',
    textAlign: 'center',
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  aggressionMeterWrapper: {
    marginHorizontal: 16,
    marginTop: IS_SMALL_SCREEN ? 5 : 8,
    paddingTop: IS_SMALL_SCREEN ? 4 : 6,
    borderTopWidth: 2,
    borderTopColor: '#000000',
  },
  aggressionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  aggressionLabel: {
    fontSize: 7.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1,
  },
  aggressionVal: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  aggressionTrack: {
    height: 10,
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 2,
    borderRadius: 5,
    overflow: 'hidden',
  },
  aggressionFill: {
    height: '100%',
    borderRadius: 3,
  },
  stadiumFloodlightLeft: {
    position: 'absolute',
    top: -100,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    zIndex: -1,
  },
  stadiumFloodlightRight: {
    position: 'absolute',
    top: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    zIndex: -1,
  },
  stadium: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    paddingHorizontal: 16,
    paddingVertical: IS_SMALL_SCREEN ? 6 : 12,
    backgroundColor: 'transparent',
    zIndex: 2,
  },
  stadiumCol: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginHorizontal: 4,
  },
  stadiumLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  stadiumColTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  handThrowText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: 8,
  },
  commentaryPanel: {
    backgroundColor: '#FFFFFF', // Flat comic speech bubble panel
    marginHorizontal: 16,
    borderRadius: 20,
    borderColor: '#000000',
    borderWidth: 3,
    padding: IS_SMALL_SCREEN ? 6 : 10,
    maxHeight: IS_SMALL_SCREEN ? 65 : 95,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    zIndex: 2,
    marginBottom: IS_SMALL_SCREEN ? 6 : 10,
  },
  commentaryTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: '#000000',
    paddingBottom: 6,
  },
  commentaryHeader: {
    fontSize: 9.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#C0392B', // Leather Cherry Red
    borderColor: '#000000',
    borderWidth: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FFFFFF',
  },
  liveText: {
    fontSize: 7,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  commentaryScroll: {
    flex: 1,
  },
  commentaryScrollContent: {
    gap: 6,
  },
  commentaryItem: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#F4E0A5', // Sand beige text cards
  },
  commentaryLine: {
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '900',
    color: '#000000',
  },
  commentaryPlaceholder: {
    fontSize: 10,
    color: '#555555',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 12,
  },
  turfControls: {
    paddingHorizontal: 12,
    paddingVertical: IS_SMALL_SCREEN ? 4 : 8,
    paddingBottom: Platform.OS === 'ios' ? 28 : 18, // Safe zone margin from system navigation bar / home indicator
    backgroundColor: '#F4E0A5', // Clay sandy pitch soil
    borderTopWidth: 3,
    borderTopColor: '#000000', // chalk crease rope
  },
  turfBoundaryOutlines: {
    borderColor: '#000000', // flat black outline
    borderWidth: 3,
    borderRadius: 20,
    padding: IS_SMALL_SCREEN ? 5 : 8,
    backgroundColor: '#FFFFFF', // High-contrast paper white grounds
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  turfTitle: {
    fontSize: 8.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginBottom: 10,
  },
  digitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: IS_SMALL_SCREEN ? 4 : 6,
  },
  digitBtn: {
    flex: 1,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  disabledDigitBtn: {
    opacity: 0.4,
  },
  digitBtnText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#000000',
  },
  transitionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(39, 174, 96, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  transitionCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  transitionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 1,
  },
  transitionBody: {
    fontSize: 12,
    color: '#222222',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 16,
    fontWeight: 'bold',
  },
  transitionTarget: {
    fontSize: 13,
    fontWeight: '900',
    color: '#C0392B',
    marginTop: 16,
    marginBottom: 24,
  },
  transitionBtn: {
    width: '100%',
    paddingVertical: 14,
    backgroundColor: '#E67E22',
    borderRadius: 16,
    borderColor: '#000000',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  transitionBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  resultsFloodlightTop: {
    position: 'absolute',
    top: -150,
    left: '20%',
    width: '60%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(244, 224, 165, 0.08)',
    opacity: 0.8,
    zIndex: -1,
  },
  resultsScrollContent: {
    padding: 24,
    alignItems: 'center',
    paddingBottom: 50,
  },
  resultsEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  resultsSubtitle: {
    fontSize: 10,
    color: '#555555',
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 12,
    lineHeight: 14,
    fontWeight: 'bold',
  },
  spotlightTrophyContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  glowingGoldBorder: {
    borderColor: '#000000',
    backgroundColor: '#F4E0A5',
  },
  glowingRedBorder: {
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
  },
  trophyInnerSpotlight: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF', // Paper white highlights
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 24,
    padding: 16,
    marginTop: 10,
    marginBottom: 32,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  resultsCardTitle: {
    fontSize: 10.5,
    color: '#000000', // sand beige title
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 16,
    textAlign: 'center',
  },
  resultsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
  },
  resultsLabel: {
    fontSize: 12,
    color: '#333333',
    fontWeight: 'bold',
  },
  resultsVal: {
    fontSize: 14,
    fontWeight: '900',
    color: '#000000',
  },
  resultsBtn: {
    width: '100%',
    maxWidth: 260,
    paddingVertical: 16,
    backgroundColor: '#E67E22', // Willow bat gold
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  resultsBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  helpCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  helpItemTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#E67E22',
    marginBottom: 4,
  },
  helpItemDesc: {
    fontSize: 10.5,
    color: '#333333',
    lineHeight: 14,
    fontWeight: 'bold',
  },
  statsPanelCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)', // Slate glassmorphic card backdrop
    borderColor: '#D4B775',
    borderWidth: 3,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    marginHorizontal: 16,
    marginTop: 16,
  },
  statsPanelTitle: {
    fontSize: 12,
    color: '#D4B775',
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 20,
    textAlign: 'center',
  },
  statsPanelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.15)',
  },
  statsPanelLabel: {
    fontSize: 13,
    color: '#E2E8F0',
    fontWeight: 'bold',
  },
  statsPanelVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#00D9FF', // Neon cyan value
  },
  resetBtn: {
    marginTop: 40,
    paddingVertical: 14,
    borderColor: '#FFFFFF',
    borderWidth: 2,
    backgroundColor: '#C0392B', // cherry red
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  activeStadiumCol: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 24,
    borderColor: '#000000',
    borderWidth: 2,
  },
  sideScoreCard: {
    backgroundColor: '#FFFFFF', // Paper white side card!
    borderColor: '#000000',
    borderWidth: 3,
    borderRadius: 16,
    padding: 8,
    marginBottom: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  sideScoreLabel: {
    fontSize: 7.5,
    color: '#555555',
    fontWeight: 'bold',
    letterSpacing: 0.8,
  },
  sideScoreValue: {
    fontSize: IS_SMALL_SCREEN ? 13 : 16,
    fontWeight: '900',
    color: '#000000',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
  },
  sideScoreRuns: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#555555',
  },
  sideScoreSubText: {
    fontSize: 6.5,
    color: '#C0392B', // cherry red
    fontWeight: '900',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  playedBadge: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 2,
    borderRadius: 10,
    paddingVertical: 2,
    paddingHorizontal: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginTop: IS_SMALL_SCREEN ? 2 : 4,
  },

  // Turf Gesture Controls Styles
  gestureBtn: {
    flex: 1,
    height: IS_SMALL_SCREEN ? 48 : 65,
    backgroundColor: '#FFFFFF', // Paper white gesture button
    borderColor: '#000000', // comic ink black outline
    borderWidth: 3,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: IS_SMALL_SCREEN ? 2 : 4,
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  activeGestureBtn: {
    borderColor: '#000000',
    backgroundColor: '#F4E0A5', // Active sandy crease beige highlight!
  },
  disabledGestureBtn: {
    opacity: 0.3,
  },
  gestureEmoji: {
    fontSize: 24,
    marginBottom: 2,
  },
  gestureLabel: {
    fontSize: 8,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 0.5,
  },
  gestureNumberBadge: {
    position: 'absolute',
    top: 5,
    right: 6,
    backgroundColor: '#C0392B', // cherry leather red runs badge
    borderRadius: 5,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  gestureNumberText: {
    fontSize: 7.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  // AI Mood Indicators
  aiMoodBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  aiMoodBadgeText: {
    fontSize: 7.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // Streak Banner
  streakBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderColor: '#8B5CF6',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginTop: 8,
  },
  streakBannerText: {
    fontSize: 9.5,
    color: '#8B5CF6',
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  // Match Popups Overlay
  matchMessageOverlay: {
    position: 'absolute',
    top: '38%', // Positioned beautifully in the middle of the screen for 4s, 6s, and OUTs!
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  matchMessageCard: {
    backgroundColor: 'rgba(6, 8, 15, 0.95)',
    borderWidth: 2,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 14,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  matchMessageText: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center',
  },

  // Red Screen Wicket Flash
  redFlashOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#A61C2C', // leather cherry red flash
    zIndex: 1000,
  },
  gameHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    backgroundColor: '#061B10', // Pitch Turf green background
  },
  gameBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(166, 28, 44, 0.1)',
    borderColor: 'rgba(166, 28, 44, 0.3)',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  gameBackBtnText: {
    color: '#A61C2C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  gameHeaderTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  backBtnHeader: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderRadius: 12,
  },
  headerWelcomeText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#00D9FF',
    letterSpacing: 1.5,
    textShadowColor: 'rgba(0, 217, 255, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  activeModeCardMultiplayer: {
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
    borderColor: '#8B5CF6',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  profileIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  nameInputLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1,
    marginBottom: 8,
    alignSelf: 'stretch',
    textAlign: 'left',
  },
  nameTextInput: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  playerNameDisplayBox: {
    width: '100%',
    backgroundColor: 'rgba(0, 217, 255, 0.05)',
    borderColor: 'rgba(0, 217, 255, 0.2)',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 6,
  },
  playerNameDisplayText: {
    color: '#00D9FF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  lobbyOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  lobbyOptionEmoji: {
    fontSize: 26,
  },
  lobbyOptionTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  lobbyOptionDesc: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 10.5,
    lineHeight: 14,
    marginTop: 2,
  },
  roomCodeDisplayBox: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 14,
  },
  roomCodeDigitContainer: {
    width: 44,
    height: 52,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderColor: '#8B5CF6',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 4,
  },
  roomCodeDigitText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
  },
  lobbyStatusTicker: {
    color: '#FFC857',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
    marginVertical: 4,
    textShadowColor: 'rgba(255, 200, 87, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  errorBanner: {
    backgroundColor: 'rgba(255, 59, 92, 0.1)',
    borderColor: 'rgba(255, 59, 92, 0.3)',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 10,
    alignItems: 'center',
  },
  errorBannerText: {
    color: '#FF3B5C',
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  connectedEmoji: {
    fontSize: 48,
    marginBottom: 8,
    color: '#10B981',
  },
  connectedTitleText: {
    color: '#10B981',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
    textShadowColor: 'rgba(16, 185, 129, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  connectedSubtitleText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 8.5,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  connectedRedirectText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10.5,
    marginTop: 16,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
