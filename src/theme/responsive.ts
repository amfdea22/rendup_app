import { useWindowDimensions } from 'react-native';

export interface ResponsiveInfo {
  width: number;
  height: number;
  isSmallMobile: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  contentMaxWidth: number;
  horizontalPadding: number;
  columns: number;
}

export function useResponsive(): ResponsiveInfo {
  const { width, height } = useWindowDimensions();
  const isSmallMobile = width < 380;

  return {
    width,
    height,
    isSmallMobile,
    isMobile: true,
    isTablet: false,
    isDesktop: false,
    contentMaxWidth: 480,
    horizontalPadding: isSmallMobile ? 12 : 16,
    columns: 1,
  };
}
