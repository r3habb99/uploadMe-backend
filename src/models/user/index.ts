import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { IUser } from '@/types/database';
import { UserRole } from '@/types/common';
import { authConfig } from '@/config';

const userSchema = new Schema<IUser>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 8,
  },
  role: {
    type: Number,
    enum: [UserRole.ADMIN, UserRole.USER],
    default: UserRole.USER,
  },
  profile: {
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },
    profilePicture: {
      type: String,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    dateOfBirth: {
      type: Date,
    },
    location: {
      type: String,
      trim: true,
    },
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  lastLogin: {
    type: Date,
  },
  emailVerified: {
    type: Boolean,
    default: false,
  },
  emailVerificationToken: {
    type: String,
  },
  passwordResetToken: {
    type: String,
  },
  passwordResetExpires: {
    type: Date,
  },
  refreshTokens: [{
    type: String,
  }],
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function(doc, ret: any) {
      delete ret['password'];
      delete ret['refreshTokens'];
      delete ret['emailVerificationToken'];
      delete ret['passwordResetToken'];
      delete ret['__v'];
      return ret;
    },
  },
});

// Virtual for id
userSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();

  this['password'] = await bcrypt.hash(this['password'], authConfig.security.bcryptSaltRounds);
  next();
});

// Instance method to compare password
userSchema.methods['comparePassword'] = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this['password']);
};

// Instance method to generate auth tokens
userSchema.methods['generateAuthTokens'] = async function() {
  const accessToken = (jwt.sign as any)(
    { id: this['_id'], email: this['email'], role: this['role'] },
    authConfig.jwt.secret,
    { expiresIn: authConfig.jwt.expiresIn }
  );

  const refreshToken = (jwt.sign as any)(
    { id: this['_id'] },
    authConfig.jwt.refreshSecret,
    { expiresIn: authConfig.jwt.refreshExpiresIn }
  );

  // Store refresh token
  this['refreshTokens'].push(refreshToken);
  await this['save']();

  return { accessToken, refreshToken };
};

export const User = mongoose.model<IUser>('User', userSchema);
