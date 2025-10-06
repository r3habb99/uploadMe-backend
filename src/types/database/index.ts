/**
 * Database model type definitions
 */

import { Document, Types } from 'mongoose';
import { UserRole, FileStatus } from '../common';

// Base document interface
export interface BaseDocument extends Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// User document interface
export interface IUser extends BaseDocument {
  email: string;
  password: string;
  role: UserRole;
  isActive: boolean;
  lastLogin?: Date;
  emailVerified: boolean;
  emailVerificationToken?: string;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  refreshTokens: string[];
  
  // Virtual fields
  id: string;
  
  // Instance methods
  comparePassword(candidatePassword: string): Promise<boolean>;
  generateAuthTokens(): Promise<{ accessToken: string; refreshToken: string }>;
  generateEmailVerificationToken(): string;
  generatePasswordResetToken(): string;
}

// File document interface
export interface IFile extends BaseDocument {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  path: string;
  url: string;
  status: FileStatus;
  uploadedBy: Types.ObjectId | IUser;
  description?: string;
  tags: string[];
  metadata: {
    width?: number;
    height?: number;
    duration?: number;
    [key: string]: any;
  };
  downloadCount: number;
  isPublic: boolean;
  expiresAt?: Date;
  
  // Virtual fields
  id: string;
  
  // Instance methods
  generateUrl(): string;
  incrementDownloadCount(): Promise<void>;
  softDelete(): Promise<void>;
}

// Session document interface (if using database sessions)
export interface ISession extends BaseDocument {
  userId: Types.ObjectId | IUser;
  token: string;
  userAgent?: string;
  ipAddress?: string;
  expiresAt: Date;
  isActive: boolean;
}

// Audit log document interface
export interface IAuditLog extends BaseDocument {
  userId?: Types.ObjectId | IUser;
  action: string;
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

// Type for populated user in file documents
export interface IFileWithUser extends Omit<IFile, 'uploadedBy'> {
  uploadedBy: IUser;
}

// Type for user with files
export interface IUserWithFiles extends IUser {
  files: IFile[];
}
