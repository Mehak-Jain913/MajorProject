/**
 * Shared Mongoose schema options that preserve the string `id` field
 * and strip MongoDB internal `_id` and `__v` keys during JSON serialization.
 */
export const createSchemaOptions = (strict = false) => ({
  strict,
  timestamps: true,
  toJSON: {
    virtuals: false,
    transform: (_doc, ret) => {
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
  toObject: {
    virtuals: false,
    transform: (_doc, ret) => {
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
});
