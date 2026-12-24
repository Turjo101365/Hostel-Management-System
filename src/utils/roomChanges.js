export const ROOM_CATEGORY_LABELS = {
  single: 'Single',
  double: 'Double',
  triple: 'Triple',
  shared: 'Shared',
}

export const getRoomChangeBadgeVariant = (status) => {
  if (status === 'Approved') return 'success'
  if (status === 'Rejected') return 'danger'
  if (status === 'Cancelled') return 'default'
  return 'warning'
}
