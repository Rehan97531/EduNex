import { tracks } from './curriculum.js';
import { flagshipReading } from './curriculum-readings.js';

const introVideos = { react: 'Tn6-PIqc4UM', node: 'TlB_eWDSMt4', express: '-MTSQjw5DrM', mongo: '-bt_y4Loofg' };

export function flagshipCourses(ownerId, { includeVideos = false, timestamp = new Date() } = {}) {
  return tracks.map((entry, rank) => {
    const [theme, tech, title, category, price, subtitle, content, questions] = entry;
    const sections = content.map(([heading, body], index) => {
      const { level, ...reading } = flagshipReading(theme, index, body);
      return { _id: theme + '-section-' + index, title: heading, level, lessons: [
        { _id: theme + '-lesson-' + index, title: heading, type: 'text', minutes: 8, preview: index === 0, required: true, ...reading },
      ] };
    });
    sections.push({ _id: theme + '-assessment', title: 'Course assessment', lessons: [{
      _id: theme + '-quiz', title: 'Final knowledge check', type: 'quiz', minutes: 8, preview: false, required: true, content: 'Complete this assessment to demonstrate your understanding.',
      quiz: { pass: 75, limit: 3, time: 10, questions: questions.map(([text, choices, correct], i) => ({ _id: theme + '-question-' + i, text, choices, correct })) },
    }] });
    if (includeVideos) sections[0].lessons[0].youtubeId = introVideos[theme];
    return { _id: theme,
      title, subtitle, category, price, theme, rank, description: subtitle + ' Work through focused readings, complete a practical project, and check your understanding with a final assessment.',
      level: 'Beginner', language: 'English', currency: 'usd', status: 'published', ownerId,
      tags: [tech, 'MERN', category], outcomes: ['Explain core ' + tech + ' concepts', 'Apply the course topics in a practical project', 'Demonstrate your understanding in a final knowledge check'],
      prerequisites: theme === 'mongo' ? 'Comfort using a computer and reading basic JSON.' : 'Basic JavaScript and familiarity with using a terminal.',
      certificate: { enabled: true, requireQuizPass: true }, sections, createdAt: timestamp, updatedAt: timestamp,
    };
  });
}
