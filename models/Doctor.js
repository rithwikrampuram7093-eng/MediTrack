const mongoose = require('mongoose');

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const availabilitySchema = new mongoose.Schema(
  {
    day: { type: String, enum: DAYS, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      unique: true,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },
    qualifications: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
      validate: {
        validator: (items) =>
          items.length <= 20 && items.every((item) => item.length > 0),
        message: 'Provide up to 20 non-empty qualifications.',
      },
    },
    experience: {
      type: Number,
      required: true,
      min: 0,
      max: 80,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 24,
    },
    availability: {
      type: [availabilitySchema],
      default: [],
      validate: {
        validator: (schedule) => {
          for (let index = 0; index < schedule.length; index += 1) {
            const slot = schedule[index];
            if (
              !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime) ||
              !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.endTime) ||
              slot.startTime >= slot.endTime
            ) {
              return false;
            }

            for (let otherIndex = index + 1; otherIndex < schedule.length; otherIndex += 1) {
              const other = schedule[otherIndex];
              if (
                slot.day === other.day &&
                slot.startTime < other.endTime &&
                other.startTime < slot.endTime
              ) {
                return false;
              }
            }
          }
          return true;
        },
        message: 'Availability must contain valid, non-overlapping time ranges.',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

doctorSchema.index({ isActive: 1, department: 1, name: 1 });
doctorSchema.index({ name: 1 });
doctorSchema.index({ name: 'text', email: 'text', specialization: 'text' });
doctorSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $type: 'objectId' } } }
);

module.exports = mongoose.model('Doctor', doctorSchema);
