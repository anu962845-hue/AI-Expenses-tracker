const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema(
  {
    month: { type: Number, required: true },
    year: { type: Number, required: true },
    totalBudget: { type: Number, required: true, default: 0 },
    category: { type: String, default: 'ALL' },
    categoryBudget: { type: Number, default: 0 },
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

module.exports = mongoose.model('Budget', budgetSchema);
