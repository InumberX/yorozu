import { useTranslation } from 'react-i18next'

import * as styles from './style.css'

import { ToolHeading } from '~/components/ui/headings/ToolHeading'
import { LayoutInner } from '~/components/ui/layouts/LayoutInner'
import { NotePanel } from '~/components/ui/panels/NotePanel'
import { PAGES } from '~/config/paths'
import { CropPanel } from '~/features/image-crop/components/CropPanel'
import { MAX_FILE_SIZE_LABEL } from '~/features/image-crop/consts'

type Props = {
  lang: string
}

// 画像切り抜きのページの中身。見出し → 切り抜きの操作 → 注記。
// 出典: yorozu アーティファクト「yorozu-cyber-net-crop」（PC）/「yorozu-cyber-net-crop-sp」（SP）。
export const ImageCropper = ({ lang }: Props) => {
  const { t } = useTranslation('pages/YZ40_100')
  const { t: tCommon } = useTranslation('common')

  return (
    <LayoutInner>
      <div className={styles.imageCropper}>
        <ToolHeading
          breadcrumbs={[{ name: PAGES.YZ10_100.getName({ lang }), url: PAGES.YZ10_100.getUrl({ lang }) }]}
          breadcrumbLabel={t('heading.breadcrumbLabel')}
          label={t('heading.label')}
          title={t('heading.title')}
          lead={t('heading.lead')}
        />
        <CropPanel />
        <NotePanel
          items={[
            { title: t('notes.limitTitle'), text: t('notes.limit', { size: MAX_FILE_SIZE_LABEL }) },
            { title: tCommon('convert.notes.privacyTitle'), text: tCommon('convert.notes.privacy') },
          ]}
        />
      </div>
    </LayoutInner>
  )
}
