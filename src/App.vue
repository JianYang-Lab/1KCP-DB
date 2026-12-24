<script setup lang="ts">
import { computed } from 'vue'
import { ConfigProvider, StyleProvider, theme as antTheme } from 'ant-design-vue'
import { useThemeStore } from '@/stores'
import './index.less'

const themeStore = useThemeStore()

const darkTheme = {
  algorithm: antTheme.darkAlgorithm,
  token: {
    colorPrimary: '#1E47FF',
    colorInfo: '#5EEAD4',
    colorSuccess: '#34D399',
    colorWarning: '#FBBF24',
    colorError: '#F87171',
    colorLink: '#5EEAD4',
    colorLinkHover: '#99F6E4',
    colorLinkActive: '#2DD4BF',
    colorText: '#F0F6FF',
    colorTextSecondary: 'rgba(214, 230, 252, 0.72)',
    colorBgBase: '#020814',
    colorBgContainer: '#06122A',
    colorBgElevated: '#0B1C3D',
    colorBorder: 'rgba(165, 220, 255, 0.16)',
    colorBorderSecondary: 'rgba(165, 220, 255, 0.1)',
    borderRadius: 8,
    fontFamily: 'Inter, Arial, sans-serif',
  },
  components: {
    Button: {
      controlHeight: 40,
      controlHeightLG: 46,
      controlHeightSM: 32,
      fontSizeLG: 16,
      colorPrimary: '#1E47FF',
      colorPrimaryHover: '#385EFF',
      colorPrimaryActive: '#1536CC',
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
      borderRadius: 8,
      algorithm: true,
    },
    Input: {
      colorBgContainer: 'rgba(6, 18, 42, 0.7)',
      colorBorder: 'rgba(165, 220, 255, 0.18)',
      colorPrimaryHover: '#5EEAD4',
      controlHeight: 42,
      controlHeightLG: 46,
      controlHeightSM: 32,
    },
    InputNumber: {
      colorBgContainer: 'rgba(6, 18, 42, 0.7)',
      colorBorder: 'rgba(165, 220, 255, 0.18)',
      controlHeight: 42,
      controlHeightLG: 46,
      controlHeightSM: 32,
    },
    Select: {
      colorBgContainer: 'rgba(6, 18, 42, 0.7)',
      colorBorder: 'rgba(165, 220, 255, 0.18)',
      controlHeight: 42,
      controlHeightLG: 46,
      controlHeightSM: 32,
    },
    Form: {
      labelColor: '#E2EEFF',
      controlHeight: 42,
    },
    Table: {
      colorBgContainer: 'rgba(6, 18, 42, 0.55)',
      headerBg: 'rgba(11, 28, 61, 0.85)',
      headerColor: '#E2EEFF',
      rowHoverBg: 'rgba(30, 71, 255, 0.12)',
      borderColor: 'rgba(165, 220, 255, 0.1)',
    },
    Menu: {
      colorSplit: 'transparent',
      colorItemBg: 'transparent',
      colorItemBgSelected: 'rgba(94, 234, 212, 0.12)',
      colorItemBgActive: 'rgba(94, 234, 212, 0.12)',
      colorItemBgHover: 'rgba(255, 255, 255, 0.06)',
      colorSubItemBg: '#06122A',
    },
    Modal: {
      contentBg: '#07142E',
      headerBg: '#07142E',
      titleColor: '#F0F6FF',
    },
    Popover: {
      colorBgElevated: '#091836',
    },
    Avatar: {
      colorTextPlaceholder: '#1E47FF',
    },
  },
}

const lightTheme = {
  algorithm: antTheme.defaultAlgorithm,
  token: {
    colorPrimary: '#0F766E',
    colorInfo: '#0F766E',
    colorSuccess: '#0F766E',
    colorWarning: '#D97706',
    colorError: '#DC2626',
    colorLink: '#0F766E',
    colorLinkHover: '#0D9488',
    colorLinkActive: '#115E59',
    colorText: '#0F172A',
    colorTextSecondary: '#475569',
    colorBgBase: '#FFFFFF',
    colorBgContainer: '#FFFFFF',
    colorBgElevated: '#FFFFFF',
    colorBorder: '#D8E1EE',
    colorBorderSecondary: '#E8EEF5',
    borderRadius: 8,
    fontFamily: 'Inter, Arial, sans-serif',
  },
  components: {
    Button: {
      controlHeight: 40,
      controlHeightLG: 46,
      controlHeightSM: 32,
      fontSizeLG: 16,
      colorPrimary: '#0F172A',
      colorPrimaryHover: '#1E293B',
      colorPrimaryActive: '#020617',
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
      borderRadius: 8,
      algorithm: true,
    },
    Input: {
      colorBgContainer: '#FFFFFF',
      colorBorder: '#CBD5E1',
      colorPrimaryHover: '#0F766E',
      controlHeight: 42,
      controlHeightLG: 46,
      controlHeightSM: 32,
    },
    InputNumber: {
      colorBgContainer: '#FFFFFF',
      colorBorder: '#CBD5E1',
      colorPrimaryHover: '#0F766E',
      controlHeight: 42,
      controlHeightLG: 46,
      controlHeightSM: 32,
    },
    Select: {
      colorBgContainer: '#FFFFFF',
      colorBorder: '#CBD5E1',
      colorPrimaryHover: '#0F766E',
      controlHeight: 42,
      controlHeightLG: 46,
      controlHeightSM: 32,
    },
    Form: {
      labelColor: '#1E293B',
      controlHeight: 42,
    },
    Table: {
      colorBgContainer: '#FFFFFF',
      headerBg: '#F8FAFC',
      headerColor: '#0F172A',
      rowHoverBg: 'rgba(15, 118, 110, 0.04)',
      borderColor: '#E8EEF5',
    },
    Menu: {
      colorSplit: 'transparent',
      colorItemBg: 'transparent',
      colorItemBgSelected: 'rgba(15, 118, 110, 0.08)',
      colorItemBgActive: 'rgba(15, 118, 110, 0.08)',
      colorItemBgHover: 'rgba(15, 23, 42, 0.04)',
      colorSubItemBg: '#FFFFFF',
    },
    Modal: {
      contentBg: '#FFFFFF',
      headerBg: '#FFFFFF',
      titleColor: '#0F172A',
    },
    Popover: {
      colorBgElevated: '#FFFFFF',
    },
    Avatar: {
      colorTextPlaceholder: '#0F766E',
    },
  },
}

const currentTheme = computed(() => (themeStore.isDark ? darkTheme : lightTheme))
</script>

<template>
  <StyleProvider hash-priority="high">
    <ConfigProvider :theme="currentTheme">
      <RouterView />
    </ConfigProvider>
  </StyleProvider>
</template>
