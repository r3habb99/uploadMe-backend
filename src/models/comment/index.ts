import mongoose, { Schema } from 'mongoose';
import { IComment } from '@/types/database';

const commentSchema = new Schema<IComment>({
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000,
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  media: {
    type: Schema.Types.ObjectId,
    ref: 'Media',
    required: true,
  },
  parentComment: {
    type: Schema.Types.ObjectId,
    ref: 'Comment',
  },
  replies: [{
    type: Schema.Types.ObjectId,
    ref: 'Comment',
  }],
  isEdited: {
    type: Boolean,
    default: false,
  },
  editedAt: {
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
commentSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

// Virtual for replies count
commentSchema.virtual('repliesCount').get(function() {
  return this.replies.length;
});

// Index for efficient queries
commentSchema.index({ media: 1, createdAt: -1 });
commentSchema.index({ author: 1, createdAt: -1 });
commentSchema.index({ parentComment: 1, createdAt: 1 });

// Instance method for soft delete
commentSchema.methods['softDelete'] = async function(): Promise<void> {
  this['content'] = '[Comment deleted]';
  await this['save']();
};

// Pre-save middleware to handle edit tracking
commentSchema.pre('save', function(next) {
  if (this.isModified('content') && !this.isNew) {
    this.isEdited = true;
    this.editedAt = new Date();
  }
  next();
});

// Post-save middleware to update parent comment replies
commentSchema.post('save', async function(doc) {
  if (doc.parentComment) {
    await mongoose.model('Comment').findByIdAndUpdate(
      doc.parentComment,
      { $addToSet: { replies: doc._id } }
    );
  }
});

// Post-remove middleware to clean up references
commentSchema.post('deleteOne', async function(doc) {
  // Remove from parent comment replies
  if (doc.parentComment) {
    await mongoose.model('Comment').findByIdAndUpdate(
      doc.parentComment,
      { $pull: { replies: doc._id } }
    );
  }
  
  // Remove from media comments
  await mongoose.model('Media').findByIdAndUpdate(
    doc.media,
    { $pull: { comments: doc._id } }
  );
  
  // Remove all replies
  await mongoose.model('Comment').deleteMany({ parentComment: doc._id });
});

export const Comment = mongoose.model<IComment>('Comment', commentSchema);
