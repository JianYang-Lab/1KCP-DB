export function gotoReport(traitName: string, geneName?: string, QTL?: string) {
  if (geneName && QTL)
    window.open(`/database/report/${traitName}?gene=${geneName}&QTL=${QTL}`)
  else
    window.open(`/database/report/${traitName}`)
}
