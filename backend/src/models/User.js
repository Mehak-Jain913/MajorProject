import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    companyName: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['ADMIN', 'SUPERVISOR', 'SUPPLIER', 'WORKER'],
      default: 'ADMIN',
      required: true,
    },
    roleName: { type: String, default: 'Project Manager', required: true },
    avatarInitials: { type: String, default: 'PM' },
    avatarUrl: { type: String, default: '' },
    preferences: {
      lowStockAlerts: { type: Boolean, default: true },
      dailyLogAlerts: { type: Boolean, default: true },
      safetyEscalations: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

export const User = mongoose.model('User', userSchema);
