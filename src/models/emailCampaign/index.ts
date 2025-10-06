import mongoose, { Schema } from 'mongoose';
import { IEmailCampaign } from '@/types/database';

const emailCampaignSchema = new Schema<IEmailCampaign>({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 300,
  },
  content: {
    type: String,
    required: true,
  },
  htmlContent: {
    type: String,
  },
  recipients: [{
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed', 'bounced'],
      default: 'pending',
    },
    sentAt: {
      type: Date,
    },
    errorMessage: {
      type: String,
    },
  }],
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  scheduledAt: {
    type: Date,
  },
  sentAt: {
    type: Date,
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'sending', 'sent', 'failed'],
    default: 'draft',
  },
  totalRecipients: {
    type: Number,
    default: 0,
  },
  successfulSends: {
    type: Number,
    default: 0,
  },
  failedSends: {
    type: Number,
    default: 0,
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
emailCampaignSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// Virtual for delivery rate
emailCampaignSchema.virtual('deliveryRate').get(function() {
  if (this.totalRecipients === 0) return 0;
  return (this.successfulSends / this.totalRecipients) * 100;
});

// Index for efficient queries
emailCampaignSchema.index({ createdBy: 1, createdAt: -1 });
emailCampaignSchema.index({ status: 1, scheduledAt: 1 });
emailCampaignSchema.index({ sentAt: -1 });

// Instance method to mark as sent
emailCampaignSchema.methods['markAsSent'] = async function(): Promise<void> {
  this['status'] = 'sent';
  this['sentAt'] = new Date();
  await this['save']();
};

// Instance method to update recipient status
emailCampaignSchema.methods['updateRecipientStatus'] = async function(
  userId: string,
  status: string,
  errorMessage?: string
): Promise<void> {
  const recipient = this['recipients'].find((r: any) => r.userId.toString() === userId);

  if (recipient) {
    recipient.status = status;
    recipient.sentAt = new Date();

    if (errorMessage) {
      recipient.errorMessage = errorMessage;
    }

    // Update counters
    if (status === 'sent') {
      this['successfulSends'] += 1;
    } else if (status === 'failed' || status === 'bounced') {
      this['failedSends'] += 1;
    }

    await this['save']();
  }
};

// Pre-save middleware to update total recipients
emailCampaignSchema.pre('save', function(next) {
  if (this.isModified('recipients')) {
    this.totalRecipients = this.recipients.length;
  }
  next();
});

export const EmailCampaign = mongoose.model<IEmailCampaign>('EmailCampaign', emailCampaignSchema);
