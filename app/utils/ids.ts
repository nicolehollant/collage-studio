export const createId = (prefix = 'el') => `${prefix}_${Math.random().toString(36).slice(2, 9)}`
