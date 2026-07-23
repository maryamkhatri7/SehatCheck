// Usage: router.post('/route', validate(schema), controller)
export const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse(req.body);
    req.body = parsed;
    next();
  } catch (error) {
    next(error); // caught by errorHandler as ZodError
  }
};
