/**
 * API-specific type definitions for REST and GraphQL
 */

import { Request } from 'express';
import { UserInfo, PaginationQuery } from '../common';

// Extended Express Request with user information
export interface AuthenticatedRequest extends Request {
  user?: UserInfo;
}

// REST API Request/Response types
export interface UploadFileRequest extends AuthenticatedRequest {
  file?: Express.Multer.File;
  files?: Express.Multer.File[];
}

export interface UploadFileResponse {
  success: boolean;
  data: {
    files: Array<{
      id: string;
      filename: string;
      originalName: string;
      size: number;
      mimetype: string;
      url: string;
    }>;
  };
  message: string;
}

export interface DownloadFileRequest extends AuthenticatedRequest {
  params: {
    fileId: string;
  };
}

export interface GetFilesRequest extends Omit<AuthenticatedRequest, 'query'> {
  query: PaginationQuery & {
    search?: string;
    mimetype?: string;
    uploadedBy?: string;
  };
}

// REST API Input types
export interface CreateUserInput {
  email: string;
  password: string;
  role?: string;
}

export interface UpdateUserInput {
  email?: string;
  role?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UpdateFileInput {
  filename?: string;
  description?: string;
  tags?: string[];
}

// REST API Filter types
export interface UserFilter {
  email?: string;
  role?: string;
  createdAfter?: Date;
  createdBefore?: Date;
}

export interface FileFilter {
  filename?: string;
  mimetype?: string;
  uploadedBy?: string;
  uploadedAfter?: Date;
  uploadedBefore?: Date;
  tags?: string[];
}
