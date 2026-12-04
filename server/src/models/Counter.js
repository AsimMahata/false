import mongoose from 'mongoose';

const CounterSchema = new mongoose.Schema(
  {
    counter_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    color: {
      type: String,
      default: '#10b981',
      trim: true,
      validate: {
        validator(v) {
          if (typeof v !== 'string' || v.trim().length === 0) return false;
          if (v.startsWith('#')) {
            return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v);
          }
          return v.length <= 50;
        },
        message: 'Invalid color format.',
      },
    },
    icon: {
      type: String,
      default: 'flame',
      trim: true,
    },
    created_date: {
      type: String,
      required: true, // Format: YYYY-MM-DD
    },
    deleted: {
      type: Boolean,
      required: true,
      default: false,
      index: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
      required: true,
    },
    updated_at: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

CounterSchema.index({ deleted: 1, created_at: 1 });

export const Counter = mongoose.model('Counter', CounterSchema);
