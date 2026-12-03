// Export schemas, not globally registered models. Import never connects or creates indexes.
import mongoose from 'mongoose';
import { capabilitiesFor, roles, tenantPermissions } from './policy.js';
import { platformPermissions } from './platform-policy.js';

const { Schema } = mongoose;
const options = { autoCreate: false, autoIndex: false, bufferCommands: false,
  strict: 'throw', versionKey: false };
const id = () => ({ type: String, required: true, match: /^[A-Za-z0-9_-]{1,60}$/ });
const date = () => ({ type: Date, required: true });
const revision = () => ({ type: Number, required: true, min: 0, validate: Number.isSafeInteger });
export const tenantSchema = new Schema({
  _id: id(), name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, maxlength: 63, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  ownerUserId: id(), status: { type: String, required: true, enum: ['pending', 'active', 'suspended', 'closed'] },
  revision: revision(), createdAt: date(), updatedAt: date(),
}, options);
tenantSchema.index({ slug: 1 }, { unique: true });
tenantSchema.index({ status: 1, createdAt: -1, _id: 1 });

export const membershipSchema = new Schema({
  _id: id(), tenantId: id(), userId: id(),
  role: { type: String, required: true, enum: roles },
  status: { type: String, required: true, enum: ['pending', 'active', 'revoked'] },
  permissions: { type: [{ type: String, enum: tenantPermissions }], default: [] },
  assignedCourseIds: { type: [{ type: String, match: /^[A-Za-z0-9_-]{1,60}$/ }], default: [],
    validate: v => v.length <= 1000 && new Set(v).size === v.length },
  revision: revision(), expiresAt: Date, revokedAt: Date, createdAt: date(), updatedAt: date(),
}, options);
membershipSchema.path('permissions').validate(function (values) {
  try { capabilitiesFor(this.role, values); return new Set(values).size === values.length; }
  catch { return false; }
}, 'Role cannot receive those delegated permissions.');
membershipSchema.index({ tenantId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ userId: 1, status: 1, tenantId: 1 });

export const platformGrantSchema = new Schema({
  _id: id(), userId: id(),
  permissions: { type: [{ type: String, enum: platformPermissions }], required: true,
    validate: v => v.length > 0 && new Set(v).size === v.length },
  status: { type: String, required: true, enum: ['active', 'revoked'] },
  revision: revision(), approvalId: id(), approvedBy: id(), approvedAt: date(),
  startsAt: date(), expiresAt: date(), revokedAt: Date, createdAt: date(),
}, options);
platformGrantSchema.path('approvedBy').validate(function (v) { return v !== this.userId; }, 'No self approval.');
platformGrantSchema.path('expiresAt').validate(function (v) {
  return this.startsAt && this.approvedAt && v > this.startsAt && this.approvedAt <= this.startsAt;
}, 'Invalid approved grant window.');
platformGrantSchema.index({ userId: 1, status: 1, expiresAt: 1 });
// All declared indexes are proposals until a separately approved registry/migration applies them.
