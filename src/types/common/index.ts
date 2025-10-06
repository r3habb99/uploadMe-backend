/**
 * Common type definitions used across the application
 */

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: PaginationInfo;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface FileInfo {
  id: string;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  path: string;
  url: string;
  uploadedAt: Date;
  uploadedBy?: string;
}

export interface UserInfo {
  id: string;
  email: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface JwtPayload {
  id: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ErrorResponse {
  error: string;
  message?: string;
  details?: any[];
  stack?: string;
}

export type SortOrder = 1 | -1 | 'asc' | 'desc';

export interface SortOptions {
  [key: string]: SortOrder;
}

export enum UserRole {
  ADMIN = 0,
  USER = 1,
}

export enum FileStatus {
  UPLOADING = 'uploading',
  UPLOADED = 'uploaded',
  PROCESSING = 'processing',
  PROCESSED = 'processed',
  ERROR = 'error',
  DELETED = 'deleted',
}

export enum MediaPrivacy {
  PUBLIC = 'public',
  PRIVATE = 'private',
}

export enum MediaApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  AUDIO = 'audio',
}

export interface MediaInteraction {
  userId: string;
  type: 'like' | 'dislike';
  createdAt: Date;
}

export interface MediaComment {
  id: string;
  userId: string;
  content: string;
  parentId?: string; // For replies
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProfile {
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  phoneNumber?: string;
  bio?: string;
  dateOfBirth?: Date;
  location?: string;
}
