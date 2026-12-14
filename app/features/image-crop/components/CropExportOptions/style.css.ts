import { style } from '@vanilla-extract/css'

import { getContainerQuery } from '~/styles/mixins/media-query.css'
import { cssVariables } from '~/styles/variables/css-variables.css'
import { fontSmall } from '~/styles/variables/font.css'
import { cssLayerComponentPage } from '~/styles/variables/layers.css'

// 出典: yorozu アーティファクト「yorozu-cyber-net-crop」の STEP 04（2 列、間 32px、下端そろえ）
export const cropExportOptions = style({
  '@layer': {
    [cssLayerComponentPage]: {
      display: 'grid',
      gap: 24,

      '@container': {
        [getContainerQuery('md')]: {
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
          alignItems: 'end',
          gap: 32,
        },
      },
    },
  },
})

export const cropExportOptions__inactive = style({
  '@layer': {
    [cssLayerComponentPage]: {
      opacity: cssVariables.opacity.disabled,
    },
  },
})

export const cropExportOptions_quality = style({
  '@layer': {
    [cssLayerComponentPage]: {
      marginBlockStart: 18,
    },
  },
})

export const cropExportOptions_action = style({
  '@layer': {
    [cssLayerComponentPage]: {
      '@container': {
        [getContainerQuery('md')]: {
          textAlign: 'end',
        },
      },
    },
  },
})

export const cropExportOptions_summary = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontSmall,
      marginBlockEnd: 16,
      lineHeight: 1.9,
      color: cssVariables.color.font.pale.hex,
      wordBreak: 'break-all',
    },
  },
})

export const cropExportOptions_summaryValue = style({
  '@layer': {
    [cssLayerComponentPage]: {
      fontWeight: cssVariables.font.weight.bold,
      color: cssVariables.color.font.white.hex,
    },
  },
})

// md 未満は横幅いっぱい（デザインの SP）
export const cropExportOptions_download = style({
  '@layer': {
    [cssLayerComponentPage]: {
      inlineSize: '100%',

      '@container': {
        [getContainerQuery('md')]: {
          inlineSize: 'auto',
        },
      },
    },
  },
})

export const cropExportOptions_failed = style({
  '@layer': {
    [cssLayerComponentPage]: {
      ...fontSmall,
      marginBlockStart: 12,
      color: cssVariables.color.font.error.hex,
      textAlign: 'start',
    },
  },
})
