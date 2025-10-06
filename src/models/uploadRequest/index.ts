import mongoose, { Schema } from 'mongoose';
import { IUploadRequest } from '@/types/database';
import { MediaPrivacy, MediaApprovalStatus } from '@/types/common';

const uploadRequestSchema = new Schema<IUploadRequest>({
  media: {
    type: Schema.Types.ObjectId,
    ref: 'Media',
    required: true,
  },
  requestedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  requestType: {
    type: String,
    enum: ['new_upload', 'privacy_change'],
    required: true,
  },
  previousPrivacy: {
    type: String,
    enum: Object.values(MediaPrivacy),
  },
  newPrivacy: {
    type: String,
    enum: Object.values(MediaPrivacy),
    required: true,
  },
  status: {
    type: String,
    enum: Object.values(MediaApprovalStatus),
    default: MediaApprovalStatus.PENDING,
  },
  reviewedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  reviewedAt: {
    type: Date,
  },
  rejectionReason: {
    type: String,
    trim: true,
  },
  adminNotes: {
    type: String,
    trim: true,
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
uploadRequestSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// Index for efficient queries
uploadRequestSchema.index({ status: 1, createdAt: -1 });
uploadRequestSchema.index({ requestedBy: 1, createdAt: -1 });
uploadRequestSchema.index({ reviewedBy: 1, reviewedAt: -1 });
uploadRequestSchema.index({ media: 1 });

// Instance method to approve request
uploadRequestSchema.methods['approve'] = async function(adminId: string, notes?: string): Promise<void> {
  this['status'] = MediaApprovalStatus.APPROVED;
  this['reviewedBy'] = adminId;
  this['reviewedAt'] = new Date();
  if (notes) {
    this['adminNotes'] = notes;
  }

  await this['save']();

  // Update the media document
  await mongoose.model('Media').findByIdAndUpdate(this['media'], {
    privacy: this['newPrivacy'],
    approvalStatus: MediaApprovalStatus.APPROVED,
    approvedBy: adminId,
    approvedAt: new Date(),
  });
};

// Instance method to reject request
uploadRequestSchema.methods['reject'] = async function(adminId: string, reason: string): Promise<void> {
  this['status'] = MediaApprovalStatus.REJECTED;
  this['reviewedBy'] = adminId;
  this['reviewedAt'] = new Date();
  this['rejectionReason'] = reason;

  await this['save']();

  // Update the media document
  await mongoose.model('Media').findByIdAndUpdate(this['media'], {
    approvalStatus: MediaApprovalStatus.REJECTED,
    rejectionReason: reason,
  });
};

export const UploadRequest = mongoose.model<IUploadRequest>('UploadRequest', uploadRequestSchema);
