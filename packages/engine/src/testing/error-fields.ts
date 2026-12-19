export const fieldsOf = (error: Error): Record<string, unknown> => ({
  ...Object.fromEntries(Object.entries(error)),
  message: error.message,
});
