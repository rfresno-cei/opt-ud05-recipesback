const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:        { type: String, required: true },
  description: { type: String, default: '' },
  ingredients: { type: String, required: true },
  time:        { type: Number, min: 1 },
  servings:    { type: Number, min: 1 },
  difficulty:  { type: String, enum: ['EA', 'ME', 'HA'], default: 'EA' },
}, { timestamps: true })

module.exports = mongoose.model('Recipe', recipeSchema);