// Public sample profiles from the EduNex demo. These have no accounts, courses, or ratings.
export const previewInstructors = [
  {
    id: 'preview-furqan', name: 'Furqan', portrait: 'furqan',
    headline: 'Python instructor · Programming fundamentals',
    bio: 'Beginner-friendly Python lessons built around simple explanations and practical coding exercises.',
  },
  {
    id: 'preview-hamza', name: 'Hamza', portrait: 'hamza',
    headline: 'PHP instructor · Backend development',
    bio: 'Hands-on PHP projects covering dynamic web pages, databases, and server-side programming.',
  },
  {
    id: 'preview-saim', name: 'Saim', portrait: 'saim',
    headline: 'Bootstrap instructor · Responsive web design',
    bio: 'Practical Bootstrap exercises for building websites that work across phones and larger screens.',
  },
  {
    id: 'preview-edunex-faculty', name: 'EduNex Faculty', portrait: 'faculty',
    headline: 'Programming instruction · Full-stack web development',
    bio: 'Project-based lessons in programming, software development, and problem-solving.',
  },
];

export const previewCategories = [
  ['Frontend', 'frontend'],
  ['Backend', 'backend'],
  ['Database', 'database'],
  ['Programming', 'programming'],
  ['Web Development', 'web development'],
  ['Business', 'business'],
  ['Language course', 'language course'],
  ['Frontend Web Development', 'frontend'],
  ['Web Development / Backend Development', 'backend'],
  ['Database Development / Backend Development', 'database'],
].map(([name, artKey]) => ({ name, artKey }));
