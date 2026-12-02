/** UI availability only; backend operations retain their own authorization. */
export function canOpenEstablishments(isSupervisor: boolean, mode: 'admin' | 'normal') {
  return isSupervisor && mode === 'admin';
}