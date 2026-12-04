import mongoose from 'mongoose';

const CounterEventSchema = new mongoose.Schema(
  {
    event_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    counter_id: {
      type: String,
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      index: true, // Format: YYYY-MM-DD
    },
    delta: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
      index: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

CounterEventSchema.index({ counter_id: 1, date: 1, timestamp: -1 });

export const CounterEvent = mongoose.model('CounterEvent', CounterEventSchema);
