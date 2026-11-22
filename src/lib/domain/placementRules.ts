import type { RefinementCtx } from 'zod'
import { i18n } from '@/lib/plugins/i18n'
import type { PlacementType } from '@/types/School/Placements/placement'

interface PlacementTarget {
  placement_type: PlacementType
  company_id?: number | null
  default_work_schedule_id?: number | null
}

export const refinePlacementTarget = (data: PlacementTarget, ctx: RefinementCtx) => {
  const { t } = i18n.global
  if (data.placement_type === 'Industry' && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: t('schoolPlacement.placements.form.validation.companyRequired') })
  }
  if (data.placement_type === 'School' && !data.default_work_schedule_id) {
    ctx.addIssue({ code: 'custom', path: ['default_work_schedule_id'], message: t('schoolPlacement.placements.form.validation.workScheduleRequired') })
  }
}
