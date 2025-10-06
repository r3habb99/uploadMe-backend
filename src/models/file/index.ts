import mongoose, { Schema } from 'mongoose';
import { IFile } from '@/types/database';
import { FileStatus } from '@/types/common';
import { serverConfig } from '@/config';

const fileSchema = new Schema<IFile>({
  filename: {
    type: String,
    required: true,
  },
  originalName: {
    type: String,
    required: true,
  },
  mimetype: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  path: {
    type: String,
    required: true,
  },
  url: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: Object.values(FileStatus),
    default: FileStatus.UPLOADED,
  },
  uploadedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  description: {
    type: String,
    trim: true,
  },
  tags: [{
    type: String,
    trim: true,
  }],
  metadata: {
    type: Schema.Types.Mixed,
    default: {},
  },
  downloadCount: {
    type: Number,
    default: 0,
  },
  isPublic: {
    type: Boolean,
    default: false,
  },
  expiresAt: {
    type: Date,
  },
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    },
  },
});

// Virtual for id
fileSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// Index for efficient queries
fileSchema.index({ uploadedBy: 1, createdAt: -1 });
fileSchema.index({ mimetype: 1 });
fileSchema.index({ tags: 1 });
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Instance method to generate URL
fileSchema.methods.generateUrl = function(): string {
  return `${serverConfig.apiPrefix}/${serverConfig.apiVersion}/files/${this._id}/download`;
};

// Instance method to increment download count
fileSchema.methods.incrementDownloadCount = async function(): Promise<void> {
  this.downloadCount += 1;
  await this.save();
};

// Instance method for soft delete
fileSchema.methods.softDelete = async function(): Promise<void> {
  this.status = FileStatus.DELETED;
  await this.save();
};

export const File = mongoose.model<IFile>('File', fileSchema);
