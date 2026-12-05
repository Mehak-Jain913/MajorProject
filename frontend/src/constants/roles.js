export const ROLES = {
  ADMIN: 'ADMIN',
  SUPERVISOR: 'SUPERVISOR',
  SUPPLIER: 'SUPPLIER',
  WORKER: 'WORKER',
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Project Manager',
  [ROLES.SUPERVISOR]: 'Site Supervisor',
  [ROLES.SUPPLIER]: 'Material Supplier',
  [ROLES.WORKER]: 'Site Worker',
};

export const ROLE_DESCRIPTIONS = {
  [ROLES.ADMIN]: 'Full workspace management for projects, sites, labour, materials, procurement, and analytics',
  [ROLES.SUPERVISOR]: 'Daily site logs, labour attendance, safety issues, material requisitions',
  [ROLES.SUPPLIER]: 'Purchase orders, delivery status, Goods Received Notes (GRN)',
  [ROLES.WORKER]: 'Shift schedules, personal attendance, task checklists',
};
