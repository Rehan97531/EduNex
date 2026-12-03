import mongoose from 'mongoose';
import { skillIds } from '../shared/skills.js';

const { Schema } = mongoose;
const nested = fields => new Schema(fields, { _id: false, id: false });
const requiredText = maxlength => ({ type: String, required: true, maxlength });
const optionalText = maxlength => ({ type: String, maxlength });
const integer = (min, max, required = true) => ({
  type: Number, min, max, required, validate: Number.isInteger,
});
const array = (type, max) => ({
  type: [type], default: undefined, required: true, validate: values => values.length <= max,
});
const identifier = requiredText(60);
const reference = ref => ({ ...identifier, ref });
const flag = { type: Boolean, required: true };
const timestamp = { type: Date, required: true };

export const courseStatuses = ['draft', 'review', 'rejected', 'published', 'unpublished', 'archived'];
export const courseLevels = ['Beginner', 'Intermediate', 'Advanced'];
export const lessonTypes = ['text', 'video', 'resource', 'quiz'];

const questionSchema = nested({
  _id: identifier, text: requiredText(400), choices: array(requiredText(240), 6), correct: integer(0, 5),
});
questionSchema.path('choices').validate(function (choices) {
  return choices.length >= 2 && new Set(choices).size === choices.length && this.correct < choices.length;
}, 'Choose at least two distinct answers and a valid correct answer.');

const quizSchema = nested({
  questions: array(questionSchema, 30), pass: integer(1, 100), limit: integer(1, 20), time: integer(0, 180),
});
quizSchema.path('questions').validate(questions => questions.length > 0, 'Add at least one quiz question.');

const studyQuestionSchema = nested({ question: requiredText(300), answer: requiredText(8000) });

export const lessonSchema = nested({
  _id: identifier, title: requiredText(120), type: { type: String, required: true, enum: lessonTypes },
  minutes: integer(1, 480), preview: flag, required: flag, content: optionalText(16000), fileId: optionalText(40),
  skillIds: { type:[String], default:undefined, validate: values => values.length <= 8 && values.every(value => skillIds.has(value)) },
  challenge: optionalText(1200),
  studyQuestions: { type: [studyQuestionSchema], default: undefined },
  downloadAllowed: { type:Boolean },
  contentFormat: { type: String, enum: ['markdown'] },
  youtubeId: { type: String, match: /^[A-Za-z0-9_-]{11}$/ },
  quiz: { type: quizSchema, required() { return this.type === 'quiz'; } },
});
lessonSchema.path('youtubeId').validate(function (value) {
  return !value || (this.preview && ['text', 'video'].includes(this.type) && !this.fileId);
}, 'YouTube videos are for public previews.');
lessonSchema.path('preview').validate(function (preview) {
  return !preview || this.type !== 'quiz';
}, 'Quizzes cannot be preview lessons.');

const sectionSchema = nested({ _id: identifier, title: requiredText(100), level: { type: String, enum: courseLevels }, lessons: array(lessonSchema, 50) });
const completionRules = nested({ enabled: flag, requireQuizPass: flag });
const courseSchema = new Schema({
  _id: identifier, ownerId: reference('User'), instructorId: { ...optionalText(60), ref: 'User' }, title: requiredText(100), subtitle: requiredText(240),
  description: optionalText(6000), category: requiredText(65), language: requiredText(40),
  level: { type: String, required: true, enum: courseLevels },
  status: { type: String, required: true, enum: courseStatuses },
  currency: { type: String, required: true, match: /^[a-z]{3}$/ }, price: integer(0, 999999),
  theme: optionalText(40), rank: Number, featured: Boolean, thumbnailId: optionalText(40),
  preferredYouTubeChannel: {type:nested({id:{type:String,required:true,match:/^UC[A-Za-z0-9_-]{22}$/},title:requiredText(200)}),default:undefined},
  tags: array(requiredText(30), 15), outcomes: array(requiredText(200), 20),
  prerequisites: optionalText(1000), reviewNote: optionalText(1000),
  certificate: { type: completionRules, required: true }, sections: array(sectionSchema, 40),
  createdAt: timestamp, updatedAt: timestamp,
}, { autoCreate: false, autoIndex: false, versionKey: false });
courseSchema.path('sections').validate(sections => {
  const lessonIds = sections.flatMap(section => section.lessons?.map(lesson => lesson._id) || []);
  return lessonIds.length <= 120 && new Set(lessonIds).size === lessonIds.length
    && new Set(sections.map(section => section._id)).size === sections.length;
}, 'Use distinct section and lesson IDs and at most 120 lessons.');

const attemptSchema = nested({
  _id: identifier, lessonId: identifier, startedAt: timestamp, expiresAt: Date,
  submittedAt: Date, score: integer(0, 100, false), passed: Boolean,
  answers: { type: [integer(0, 5)], default: undefined },
});
const certificateSchema = nested({
  code: identifier, holder: requiredText(80), course: requiredText(100),
  instructor: optionalText(80), issuedAt: timestamp, revokedAt: Date, revokedBy: String,
});
const enrollmentSchema = new Schema({
  _id: identifier, userId: reference('User'), courseId: reference('Course'),
  status: { type: String, required: true, enum: ['active', 'revoked'] },
  source: { type: String, required: true, enum: ['free', 'payment', 'demo', 'admin'] },
  completed: { type: [identifier], default: undefined, required: true },
  attempts: { type: [attemptSchema], default: undefined, required: true },
  lastLessonId: optionalText(60), lastAt: Date, finishedAt: Date, accessUpdatedAt: Date,
  certificate: certificateSchema, createdAt: timestamp,
}, { autoCreate: false, autoIndex: false, versionKey: false });

const reviewSchema = new Schema({
  courseId: reference('Course'), userId: reference('User'), name: requiredText(80),
  rating: integer(1, 5), comment: { ...optionalText(1000), validate: value => !value || value.trim().length >= 10 },
  showcase: flag, createdAt: timestamp, updatedAt: timestamp,
}, { autoCreate: false, autoIndex: false, versionKey: false });

export const Course = mongoose.model('Course', courseSchema, 'courses');
export const Enrollment = mongoose.model('Enrollment', enrollmentSchema, 'enrollments');
export const Review = mongoose.model('Review', reviewSchema, 'reviews');

export async function validateRecord(model, value) {
  // Keep existing native-driver writes, including their atomic upserts and return values.
  await new model(value).validate();
}
