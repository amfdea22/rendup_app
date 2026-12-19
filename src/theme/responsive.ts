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
  const isMobile = width < 640;
  const isTablet = width >= 640 && width < 1024;
  const isDesktop = width >= 1024;

  const contentMaxWidth = isDesktop ? 1120 : isTablet ? 780 : 540;
  const horizontalPadding = isDesktop ? 28 : isTablet ? 22 : isSmallMobile ? 12 : 16;
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;

  return {
    width,
    height,
    isSmallMobile,
    isMobile,
    isTablet,
    isDesktop,
    contentMaxWidth,
    horizontalPadding,
    columns,
  };
}
