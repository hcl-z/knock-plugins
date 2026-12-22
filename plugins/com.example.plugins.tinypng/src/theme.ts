import { colorScheme } from 'nsh'
import { ICONS } from './icons'

export type ToastKind = 'success' | 'error' | 'info' | 'warning'

export type Palette = {
  bgPage: string
  bgColor: string
  textPrimary: string
  textRegular: string
  textSecondary: string
  textPlaceholder: string
  textDisabled: string
  borderColor: string
  borderColorLight: string
  borderColorLighter: string
  fillColorDark: string
  fillColor: string
  fillColorLight: string
  fillColorBlank: string
  colorPrimary: string
  colorPrimaryLight3: string
  colorPrimaryLight5: string
  colorPrimaryLight7: string
  colorPrimaryLight8: string
  colorPrimaryLight9: string
  colorPrimaryDark2: string
  colorSuccess: string
  colorSuccessLight3: string
  colorSuccessLight5: string
  colorSuccessLight7: string
  colorSuccessLight8: string
  colorSuccessLight9: string
  colorSuccessDark2: string
  colorWarning: string
  colorWarningLight3: string
  colorWarningLight5: string
  colorWarningLight7: string
  colorWarningLight8: string
  colorWarningLight9: string
  colorWarningDark2: string
  colorDanger: string
  colorDangerLight3: string
  colorDangerLight5: string
  colorDangerLight7: string
  colorDangerLight8: string
  colorDangerLight9: string
  colorDangerDark2: string
  colorInfo: string
  colorInfoLight3: string
  colorInfoLight5: string
  colorInfoLight7: string
  colorInfoLight8: string
  colorInfoLight9: string
  colorInfoDark2: string
  maskColor: string
  maskColorExtraLight: string
  boxShadow: string
  activeTab: string
  white: string
}

const LIGHT: Palette = {
  bgPage: '#ffffff',
  bgColor: '#ffffff',
  textPrimary: '#303133',
  textRegular: '#606266',
  textSecondary: '#909399',
  textPlaceholder: '#a8abb2',
  textDisabled: '#c0c4cc',
  borderColor: '#dcdfe6',
  borderColorLight: '#e4e7ed',
  borderColorLighter: '#ebeef5',
  fillColorDark: '#ebedf0',
  fillColor: '#f0f2f5',
  fillColorLight: '#f5f7fa',
  fillColorBlank: '#ffffff',
  colorPrimary: '#409eff',
  colorPrimaryLight3: '#79bbff',
  colorPrimaryLight5: '#a0cfff',
  colorPrimaryLight7: '#c6e2ff',
  colorPrimaryLight8: '#d9ecff',
  colorPrimaryLight9: '#ecf5ff',
  colorPrimaryDark2: '#337ecc',
  colorSuccess: '#67c23a',
  colorSuccessLight3: '#95d475',
  colorSuccessLight5: '#b3e19d',
  colorSuccessLight7: '#d1edc4',
  colorSuccessLight8: '#e1f3d8',
  colorSuccessLight9: '#f0f9eb',
  colorSuccessDark2: '#529b2e',
  colorWarning: '#e6a23c',
  colorWarningLight3: '#eebe77',
  colorWarningLight5: '#f3d19e',
  colorWarningLight7: '#f8e3c5',
  colorWarningLight8: '#faecd8',
  colorWarningLight9: '#fdf6ec',
  colorWarningDark2: '#b88230',
  colorDanger: '#f56c6c',
  colorDangerLight3: '#f89898',
  colorDangerLight5: '#fab6b6',
  colorDangerLight7: '#fcd3d3',
  colorDangerLight8: '#fde2e2',
  colorDangerLight9: '#fef0f0',
  colorDangerDark2: '#c45656',
  colorInfo: '#909399',
  colorInfoLight3: '#b1b3b8',
  colorInfoLight5: '#c8c9cc',
  colorInfoLight7: '#dedfe0',
  colorInfoLight8: '#e9e9eb',
  colorInfoLight9: '#f4f4f5',
  colorInfoDark2: '#73767a',
  maskColor: '#ffffffe6',
  maskColorExtraLight: '#ffffff4d',
  boxShadow: '0px 12px 32px 4px #0000000a, 0px 8px 20px #00000014',
  activeTab: '#90caf9',
  white: '#ffffff',
}

const DARK: Palette = {
  bgPage: '#303133',
  bgColor: '#141414',
  textPrimary: '#e5eaf3',
  textRegular: '#cfd3dc',
  textSecondary: '#a3a6ad',
  textPlaceholder: '#8d9095',
  textDisabled: '#6c6e72',
  borderColor: '#4c4d4f',
  borderColorLight: '#414243',
  borderColorLighter: '#363637',
  fillColorDark: '#39393a',
  fillColor: '#303030',
  fillColorLight: '#262727',
  fillColorBlank: '#141414',
  colorPrimary: '#409eff',
  colorPrimaryLight3: '#3375b9',
  colorPrimaryLight5: '#2a598a',
  colorPrimaryLight7: '#213d5b',
  colorPrimaryLight8: '#1d3043',
  colorPrimaryLight9: '#18222b',
  colorPrimaryDark2: '#66b1ff',
  colorSuccess: '#67c23a',
  colorSuccessLight3: '#4e8e2f',
  colorSuccessLight5: '#3e6b27',
  colorSuccessLight7: '#2d481f',
  colorSuccessLight8: '#25371c',
  colorSuccessLight9: '#1c2518',
  colorSuccessDark2: '#85ce61',
  colorWarning: '#e6a23c',
  colorWarningLight3: '#a77730',
  colorWarningLight5: '#7d5b28',
  colorWarningLight7: '#533f20',
  colorWarningLight8: '#3e301c',
  colorWarningLight9: '#292218',
  colorWarningDark2: '#ebb563',
  colorDanger: '#f56c6c',
  colorDangerLight3: '#b25252',
  colorDangerLight5: '#854040',
  colorDangerLight7: '#582e2e',
  colorDangerLight8: '#412626',
  colorDangerLight9: '#2a1d1d',
  colorDangerDark2: '#f78989',
  colorInfo: '#909399',
  colorInfoLight3: '#6b6d71',
  colorInfoLight5: '#525457',
  colorInfoLight7: '#393a3c',
  colorInfoLight8: '#2d2d2f',
  colorInfoLight9: '#202121',
  colorInfoDark2: '#a6a9ad',
  maskColor: '#000000cc',
  maskColorExtraLight: '#0000004d',
  boxShadow: '0px 12px 32px 4px #0000005c, 0px 8px 20px #000000b8',
  activeTab: '#90caf9',
  white: '#ffffff',
}

function pick(key: keyof Palette): string {
  return colorScheme() === 'dark' ? DARK[key] : LIGHT[key]
}

export const COLOR: Palette = {
  get bgPage() {
    return pick('bgPage')
  },
  get bgColor() {
    return pick('bgColor')
  },
  get textPrimary() {
    return pick('textPrimary')
  },
  get textRegular() {
    return pick('textRegular')
  },
  get textSecondary() {
    return pick('textSecondary')
  },
  get textPlaceholder() {
    return pick('textPlaceholder')
  },
  get textDisabled() {
    return pick('textDisabled')
  },
  get borderColor() {
    return pick('borderColor')
  },
  get borderColorLight() {
    return pick('borderColorLight')
  },
  get borderColorLighter() {
    return pick('borderColorLighter')
  },
  get fillColorDark() {
    return pick('fillColorDark')
  },
  get fillColor() {
    return pick('fillColor')
  },
  get fillColorLight() {
    return pick('fillColorLight')
  },
  get fillColorBlank() {
    return pick('fillColorBlank')
  },
  get colorPrimary() {
    return pick('colorPrimary')
  },
  get colorPrimaryLight3() {
    return pick('colorPrimaryLight3')
  },
  get colorPrimaryLight5() {
    return pick('colorPrimaryLight5')
  },
  get colorPrimaryLight7() {
    return pick('colorPrimaryLight7')
  },
  get colorPrimaryLight8() {
    return pick('colorPrimaryLight8')
  },
  get colorPrimaryLight9() {
    return pick('colorPrimaryLight9')
  },
  get colorPrimaryDark2() {
    return pick('colorPrimaryDark2')
  },
  get colorSuccess() {
    return pick('colorSuccess')
  },
  get colorSuccessLight3() {
    return pick('colorSuccessLight3')
  },
  get colorSuccessLight5() {
    return pick('colorSuccessLight5')
  },
  get colorSuccessLight7() {
    return pick('colorSuccessLight7')
  },
  get colorSuccessLight8() {
    return pick('colorSuccessLight8')
  },
  get colorSuccessLight9() {
    return pick('colorSuccessLight9')
  },
  get colorSuccessDark2() {
    return pick('colorSuccessDark2')
  },
  get colorWarning() {
    return pick('colorWarning')
  },
  get colorWarningLight3() {
    return pick('colorWarningLight3')
  },
  get colorWarningLight5() {
    return pick('colorWarningLight5')
  },
  get colorWarningLight7() {
    return pick('colorWarningLight7')
  },
  get colorWarningLight8() {
    return pick('colorWarningLight8')
  },
  get colorWarningLight9() {
    return pick('colorWarningLight9')
  },
  get colorWarningDark2() {
    return pick('colorWarningDark2')
  },
  get colorDanger() {
    return pick('colorDanger')
  },
  get colorDangerLight3() {
    return pick('colorDangerLight3')
  },
  get colorDangerLight5() {
    return pick('colorDangerLight5')
  },
  get colorDangerLight7() {
    return pick('colorDangerLight7')
  },
  get colorDangerLight8() {
    return pick('colorDangerLight8')
  },
  get colorDangerLight9() {
    return pick('colorDangerLight9')
  },
  get colorDangerDark2() {
    return pick('colorDangerDark2')
  },
  get colorInfo() {
    return pick('colorInfo')
  },
  get colorInfoLight3() {
    return pick('colorInfoLight3')
  },
  get colorInfoLight5() {
    return pick('colorInfoLight5')
  },
  get colorInfoLight7() {
    return pick('colorInfoLight7')
  },
  get colorInfoLight8() {
    return pick('colorInfoLight8')
  },
  get colorInfoLight9() {
    return pick('colorInfoLight9')
  },
  get colorInfoDark2() {
    return pick('colorInfoDark2')
  },
  get maskColor() {
    return pick('maskColor')
  },
  get maskColorExtraLight() {
    return pick('maskColorExtraLight')
  },
  get boxShadow() {
    return pick('boxShadow')
  },
  get activeTab() {
    return pick('activeTab')
  },
  get white() {
    return pick('white')
  },
}

export function toastStyle(kind: ToastKind): { bg: string; border: string; color: string; icon: string } {
  if (kind === 'success') {
    return { bg: COLOR.colorSuccessLight9, border: COLOR.colorSuccessLight8, color: COLOR.colorSuccess, icon: ICONS.toast_success }
  }
  if (kind === 'error') {
    return { bg: COLOR.colorDangerLight9, border: COLOR.colorDangerLight8, color: COLOR.colorDanger, icon: ICONS.toast_error }
  }
  if (kind === 'warning') {
    return { bg: COLOR.colorWarningLight9, border: COLOR.colorWarningLight8, color: COLOR.colorWarning, icon: ICONS.toast_warning }
  }
  return { bg: COLOR.colorInfoLight9, border: COLOR.colorInfoLight8, color: COLOR.colorInfo, icon: ICONS.toast_info }
}
