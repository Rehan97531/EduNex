import mongoose from 'mongoose';
import { tracks } from './curriculum.js';
import { flagshipReading } from './curriculum-readings.js';
import { Course, validateRecord } from './course-models.js';
import { db, now } from './db.js';

const apply = process.argv.includes('--apply');
await mongoose.connect(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/edunex', { serverSelectionTimeoutMS: 5000 });
try {
  for (const [track, , , , , , topics] of tracks) {
    const courses = db('courses');
    const course = await courses.findOne({ _id: track, theme: track });
    if (!course) {
      console.log(track + ': flagship course was not found.');
      continue;
    }
    const expected = new Map(topics.map(([title, introduction], index) => [
      track + '-section-' + index, { title, introduction, id: track + '-lesson-' + index, index },
    ]));
    let readings = 0;
    let levels = 0;
    const sections = course.sections.map(section => {
      const topic = expected.get(section._id);
      const lesson = topic && section.lessons.find(item => item._id === topic.id && item.title === topic.title && item.type === 'text');
      if (!lesson) return section;
      const { level, ...reading } = flagshipReading(track, topic.index, topic.introduction);
      const addLevel = !section.level;
      const addReading = !lesson.contentFormat && lesson.content === topic.introduction;
      if (addLevel) levels += 1;
      if (addReading) readings += 1;
      return {
        ...section,
        level: section.level || level,
        lessons: addReading ? section.lessons.map(item => item._id === lesson._id ? { ...item, ...reading } : item) : section.lessons,
      };
    });
    if (levels || readings) {
      const updatedAt = now();
      await validateRecord(Course, { ...course, sections, updatedAt });
      if (apply) {
        const result = await courses.updateOne({ _id: track, sections: course.sections, updatedAt: course.updatedAt ?? { $exists: false } },
          { $set: { sections, updatedAt } });
        if (!result.modifiedCount) throw new Error(track + ' changed during the upgrade. Rerun the command.');
      }
    }
    console.log(track + ': ' + levels + ' section levels, ' + readings + ' detailed readings ' + (apply ? 'applied' : 'ready'));
  }
} finally {
  await mongoose.disconnect();
}
