/**
 * Database model type definitions
 */

import { Document, Types } from 'mongoose';
import { UserRole, FileStatus, MediaPrivacy, MediaApprovalStatus, MediaType, MediaInteraction, MediaComment, UserProfile } from '../common';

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
  profile: UserProfile;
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

// Media document interface (updated from File)
export interface IMedia extends BaseDocument {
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
  privacy: MediaPrivacy;
  approvalStatus: MediaApprovalStatus;
  approvedBy?: Types.ObjectId | IUser;
  approvedAt?: Date;
  rejectionReason?: string;
  mediaType: MediaType;
  likes: MediaInteraction[];
  dislikes: MediaInteraction[];
  comments: Types.ObjectId[] | IComment[];
  expiresAt?: Date;

  // Virtual fields
  id: string;
  likesCount: number;
  dislikesCount: number;
  commentsCount: number;

  // Instance methods
  generateUrl(): string;
  incrementDownloadCount(): Promise<void>;
  softDelete(): Promise<void>;
  addLike(userId: string): Promise<void>;
  removeLike(userId: string): Promise<void>;
  addDislike(userId: string): Promise<void>;
  removeDislike(userId: string): Promise<void>;
  hasUserLiked(userId: string): boolean;
  hasUserDisliked(userId: string): boolean;
}

// Keep File interface for backward compatibility
export interface IFile extends IMedia {}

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

// Comment document interface
export interface IComment extends BaseDocument {
  content: string;
  author: Types.ObjectId | IUser;
  media: Types.ObjectId | IMedia;
  parentComment?: Types.ObjectId | IComment; // For replies
  replies: Types.ObjectId[] | IComment[];
  isEdited: boolean;
  editedAt?: Date;

  // Virtual fields
  id: string;
  repliesCount: number;

  // Instance methods
  softDelete(): Promise<void>;
}

// Upload Request document interface
export interface IUploadRequest extends BaseDocument {
  media: Types.ObjectId | IMedia;
  requestedBy: Types.ObjectId | IUser;
  requestType: 'new_upload' | 'privacy_change';
  previousPrivacy?: MediaPrivacy;
  newPrivacy: MediaPrivacy;
  status: MediaApprovalStatus;
  reviewedBy?: Types.ObjectId | IUser;
  reviewedAt?: Date;
  rejectionReason?: string;
  adminNotes?: string;

  // Virtual fields
  id: string;

  // Instance methods
  approve(adminId: string, notes?: string): Promise<void>;
  reject(adminId: string, reason: string): Promise<void>;
}

// Email Campaign document interface
export interface IEmailCampaign extends BaseDocument {
  title: string;
  subject: string;
  content: string;
  htmlContent?: string;
  recipients: {
    userId: Types.ObjectId | IUser;
    email: string;
    status: 'pending' | 'sent' | 'failed' | 'bounced';
    sentAt?: Date;
    errorMessage?: string;
  }[];
  createdBy: Types.ObjectId | IUser;
  scheduledAt?: Date;
  sentAt?: Date;
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed';
  totalRecipients: number;
  successfulSends: number;
  failedSends: number;

  // Virtual fields
  id: string;
  deliveryRate: number;

  // Instance methods
  markAsSent(): Promise<void>;
  updateRecipientStatus(userId: string, status: string, errorMessage?: string): Promise<void>;
}

// Type for user with files
export interface IUserWithFiles extends IUser {
  files: IFile[];
}

// Type for populated media with user
export interface IMediaWithUser extends Omit<IMedia, 'uploadedBy'> {
  uploadedBy: IUser;
}

// Type for media with comments populated
export interface IMediaWithComments extends Omit<IMedia, 'comments'> {
  comments: IComment[];
}
