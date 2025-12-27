import React, {useEffect, useState, useRef, ReactNode, forwardRef, useImperativeHandle} from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Keyboard,
  Platform,
  ViewStyle,
  Animated,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {theme} from '../theme';
import {Text} from './Text';

interface BottomModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxHeight?: string;
  headerRight?: ReactNode;
}

export interface BottomModalRef {
  scrollTo: (options: {y: number; animated?: boolean}) => void;
  scrollToEnd: (options?: {animated?: boolean}) => void;
}

/**
 * BottomModal - A standardized bottom sheet modal component
 * 
 * Features:
 * - Keyboard avoidance
 * - Safe area handling
 * - Sticky footer
 * - Scrollable content
 * - Backdrop dismiss
 */
export const BottomModal = forwardRef<BottomModalRef, BottomModalProps>(({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxHeight = '85%',
  headerRight,
}, ref) => {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(300)).current;
  const scrollViewRef = useRef<ScrollView>(null);
  
  useImperativeHandle(ref, () => ({
    scrollTo: (options: {y: number; animated?: boolean}) => {
      scrollViewRef.current?.scrollTo({ y: options.y, animated: options.animated !== false });
    },
    scrollToEnd: (options?: {animated?: boolean}) => {
      scrollViewRef.current?.scrollToEnd({ animated: options?.animated !== false });
    },
  }));


  // Animation for modal opening
  useEffect(() => {
    if (visible && !isClosing) {
      setIsClosing(false);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          speed: 14,
          bounciness: 4,
        }),
      ]).start();
    }
  }, [visible, fadeAnim, slideAnim, isClosing]);

  const handleClose = () => {
    setIsClosing(true);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 300,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsClosing(false);
      onClose();
    });
  };

  // Keyboard listeners
  useEffect(() => {
    const showListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  // Adjust max height when keyboard is visible to prevent content going off screen
  const adjustedMaxHeight = keyboardHeight > 0 
    ? `${100 - ((keyboardHeight / 7.5))}%`  // Dynamically reduce height based on keyboard
    : maxHeight;

  return (
    <Modal
      visible={visible || isClosing}
      transparent
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
      presentationStyle="overFullScreen"
      hardwareAccelerated>
      <Animated.View style={[styles.overlay, {opacity: fadeAnim}]}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleClose}
        />
        <Animated.View
          style={[
            styles.modalContainer,
            {maxHeight: adjustedMaxHeight},
            {transform: [{translateY: slideAnim}]},
            keyboardHeight > 0 && {
              marginBottom: keyboardHeight - (Platform.OS === 'ios' ? insets.bottom : 0),
            },
          ]}>
          <View style={styles.handle} />
          
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Text variant="heading">{title}</Text>
                {subtitle && (
                  <Text variant="body" color="textSecondary">
                    {subtitle}
                  </Text>
                )}
              </View>
              {headerRight && (
                <View style={styles.headerRight}>
                  {headerRight}
                </View>
              )}
            </View>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            contentContainerStyle={[
              styles.scrollContent,
              footer && {paddingBottom: 100}
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>

          {footer && (
            <View style={[styles.footerContainer, {paddingBottom: Math.max(insets.bottom, 16) + 16}]}>
              {footer}
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdrop: {
    flex: 1,
  },
  modalContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surfaceElevated,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    display: 'flex',
    flexDirection: 'column',
    ...theme.shadows.lg,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    marginLeft: theme.spacing.md,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
  },
  footerContainer: {
    flexShrink: 0,
    backgroundColor: theme.colors.surfaceElevated,
  },
});

