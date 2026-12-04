const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema(
  {
    contactId: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    shareAmount: { type: Number, required: true, min: 0 },
    isPaid: { type: Boolean, default: false },
  },
  { _id: false }
);

const splitExpenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    totalAmount: { type: Number, required: true, min: 0.01 },
    category: { type: String, default: 'Food', trim: true },
    date: { type: String, required: true },
    paidBy: { type: String, default: 'You', trim: true },
    splitType: { type: String, enum: ['equal', 'custom'], default: 'equal' },
    notes: { type: String, default: '' },
    participants: { type: [participantSchema], default: [] },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  {
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        ret.id = ret._id.toString();
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('SplitExpense', splitExpenseSchema);
