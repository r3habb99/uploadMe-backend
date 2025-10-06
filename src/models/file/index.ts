import mongoose, { Schema } from 'mongoose';
import { IMedia, IFile } from '@/types/database';
import { FileStatus, MediaPrivacy, MediaApprovalStatus, MediaType } from '@/types/common';
import { serverConfig } from '@/config';

const mediaSchema = new Schema<IMedia>({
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
  privacy: {
    type: String,
    enum: Object.values(MediaPrivacy),
    default: MediaPrivacy.PRIVATE,
  },
  approvalStatus: {
    type: String,
    enum: Object.values(MediaApprovalStatus),
    default: MediaApprovalStatus.PENDING,
  },
  approvedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  approvedAt: {
    type: Date,
  },
  rejectionReason: {
    type: String,
    trim: true,
  },
  mediaType: {
    type: String,
    enum: Object.values(MediaType),
    required: true,
    default: function() {
      // Set default based on mimetype if available
      if (this.mimetype) {
        const mimetype = this.mimetype.toLowerCase();
        if (mimetype.startsWith('image/')) {
          return MediaType.IMAGE;
        } else if (mimetype.startsWith('video/')) {
          return MediaType.VIDEO;
        } else if (mimetype.startsWith('audio/')) {
          return MediaType.AUDIO;
        } else {
          return MediaType.DOCUMENT;
        }
      }
      return MediaType.DOCUMENT; // fallback
    },
  },
  likes: [{
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      default: 'like',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }],
  dislikes: [{
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      default: 'dislike',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }],
  comments: [{
    type: Schema.Types.ObjectId,
    ref: 'Comment',
  }],
  expiresAt: {
    type: Date,
  },
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function(_doc, ret: any) {
      delete ret['__v'];
      return ret;
    },
  },
});

// Virtual for id
mediaSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// Virtual for likes count
mediaSchema.virtual('likesCount').get(function() {
  return this.likes.length;
});

// Virtual for dislikes count
mediaSchema.virtual('dislikesCount').get(function() {
  return this.dislikes.length;
});

// Virtual for comments count
mediaSchema.virtual('commentsCount').get(function() {
  return this.comments.length;
});

// Index for efficient queries
mediaSchema.index({ uploadedBy: 1, createdAt: -1 });
mediaSchema.index({ mimetype: 1 });
mediaSchema.index({ tags: 1 });
mediaSchema.index({ privacy: 1, approvalStatus: 1 });
mediaSchema.index({ mediaType: 1 });
mediaSchema.index({ approvalStatus: 1, createdAt: -1 });
mediaSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Instance method to generate URL
mediaSchema.methods['generateUrl'] = function(): string {
  return `${serverConfig.apiPrefix}/${serverConfig.apiVersion}/media/${this['_id']}/download`;
};

// Instance method to increment download count
mediaSchema.methods['incrementDownloadCount'] = async function(): Promise<void> {
  this['downloadCount'] += 1;
  await this['save']();
};

// Instance method for soft delete
mediaSchema.methods['softDelete'] = async function(): Promise<void> {
  this['status'] = FileStatus.DELETED;
  await this['save']();
};

// Instance method to add like
mediaSchema.methods['addLike'] = async function(userId: string): Promise<void> {
  // Remove any existing dislike
  this['dislikes'] = this['dislikes'].filter((dislike: any) => dislike.userId.toString() !== userId);

  // Add like if not already liked
  const existingLike = this['likes'].find((like: any) => like.userId.toString() === userId);
  if (!existingLike) {
    this['likes'].push({ userId, type: 'like', createdAt: new Date() });
  }

  await this['save']();
};

// Instance method to remove like
mediaSchema.methods['removeLike'] = async function(userId: string): Promise<void> {
  this['likes'] = this['likes'].filter((like: any) => like.userId.toString() !== userId);
  await this['save']();
};

// Instance method to add dislike
mediaSchema.methods['addDislike'] = async function(userId: string): Promise<void> {
  // Remove any existing like
  this['likes'] = this['likes'].filter((like: any) => like.userId.toString() !== userId);

  // Add dislike if not already disliked
  const existingDislike = this['dislikes'].find((dislike: any) => dislike.userId.toString() === userId);
  if (!existingDislike) {
    this['dislikes'].push({ userId, type: 'dislike', createdAt: new Date() });
  }

  await this['save']();
};

// Instance method to remove dislike
mediaSchema.methods['removeDislike'] = async function(userId: string): Promise<void> {
  this['dislikes'] = this['dislikes'].filter((dislike: any) => dislike.userId.toString() !== userId);
  await this['save']();
};

// Instance method to check if user has liked
mediaSchema.methods['hasUserLiked'] = function(userId: string): boolean {
  return this['likes'].some((like: any) => like.userId.toString() === userId);
};

// Instance method to check if user has disliked
mediaSchema.methods['hasUserDisliked'] = function(userId: string): boolean {
  return this['dislikes'].some((dislike: any) => dislike.userId.toString() === userId);
};

// Pre-save middleware to determine media type from mimetype
mediaSchema.pre('save', function(next) {
  console.log('Pre-save hook triggered:', {
    isNew: this.isNew,
    isModified: this.isModified('mimetype'),
    mimetype: this.mimetype,
    currentMediaType: this.mediaType
  });

  // Set mediaType for new documents or when mimetype is modified
  if (this.isNew || this.isModified('mimetype')) {
    const mimetype = this.mimetype.toLowerCase();

    if (mimetype.startsWith('image/')) {
      this.mediaType = MediaType.IMAGE;
    } else if (mimetype.startsWith('video/')) {
      this.mediaType = MediaType.VIDEO;
    } else if (mimetype.startsWith('audio/')) {
      this.mediaType = MediaType.AUDIO;
    } else {
      this.mediaType = MediaType.DOCUMENT;
    }

    console.log('MediaType set to:', this.mediaType);

    // Auto-approve private uploads
    if (this.privacy === MediaPrivacy.PRIVATE && this.approvalStatus === MediaApprovalStatus.PENDING) {
      this.approvalStatus = MediaApprovalStatus.APPROVED;
      this.approvedAt = new Date();
    }
  }

  next();
});

export const Media = mongoose.model<IMedia>('Media', mediaSchema);

// Keep File model for backward compatibility
export const File = Media;
