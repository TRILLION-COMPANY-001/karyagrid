const mongoose = require('mongoose');

module.exports = function tenantScope(schema) {
  schema.add({
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
  });

  ['find', 'findOne', 'findOneAndUpdate', 'countDocuments', 'updateOne', 'deleteOne'].forEach((op) => {
    schema.pre(op, function () {
      const tid = this.getOptions().tenantId;
      if (!tid) throw new Error('tenantId option is required'); // fail closed
      this.where({ tenantId: tid });
    });
  });
};