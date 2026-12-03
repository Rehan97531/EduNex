import {  } from './db.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';

import { courseReadDb } from './tenancy/route-context.js';
const ignored = new Set('about this that tell what which when where then can could does how have from with will would please explain course lesson mean work help difference between question main topic generate summary example examples summarize questions about code does use using kya hai hain kaise kaisay mein mujhe batao والی میں کیسے کیا'.split(' '));
const words = text => (text.toLowerCase().match(/\p{L}[\p{L}\p{M}\p{N}_]*(?:\.\p{L}+)?/gu) || []).filter(word => word.length >= 3 && !ignored.has(word));

export function retrieve(course, question, lessonId, history = [], quickAction = false) {
  const terms = [...new Set(words(question))].slice(0, 55);
  const previous = history.at(-1);
  const contextual = quickAction || /\b(it|that|this|those|same|yeh|iska|isko|aur|uska|phir)\b|اس کا|اسے|مزید/iu.test(question);
  const previousIds = contextual ? new Set(previous?.citations?.map(item => item.lessonId) || []) : new Set();
  return course.sections.flatMap(section => section.lessons.flatMap(lesson => {
    if (lesson.type === 'quiz' || (!lesson.content && !lesson.fileId)) return [];
    const title = new Set(words(section.title + ' ' + lesson.title));
    const body = new Set(words(lesson.content || ''));
    const matches = terms.reduce((score, term) => score + (title.has(term) ? 3 : Number(body.has(term))), 0);
    const preferred = lesson._id === lessonId;
    const score = matches + (preferred && (quickAction || contextual) ? 8 : preferred && matches ? 1 : 0) + (previousIds.has(lesson._id) ? 2 : 0);
    return score ? [{ lesson, section: section.title, score }] : [];
  })).sort((a, b) => b.score - a.score).slice(0, 3);
}

export async function courseMaterials(course, selected, allowPdf) {
  const fileIds = selected.map(({ lesson }) => lesson.fileId).filter(Boolean);
  const assets = fileIds.length ? await courseReadDb(course,'assets').find({
    _id: { $in: fileIds }, ownerId: course.ownerId, type: { $in: ['application/pdf', 'text/plain'] },
    $expr: { $lte: [{ $binarySize: '$bytes' }, 256 * 1024] },
  }, { projection: { type: 1, name: 1, bytes: 1 } }).toArray() : [];
  const byId = new Map(assets.map(asset => [asset._id, asset]));
  let attachedPdf = false;
  return selected.map(({ lesson, section }) => {
    const asset = byId.get(lesson.fileId);
    const buffer = asset && Buffer.from(asset.bytes.value());
    const text = [lesson.content?.slice(0, 1500), asset?.type === 'text/plain' && buffer.toString('utf8', 0, 1500)].filter(Boolean).join('\n\n');
    const material = { lessonId: lesson._id, title: lesson.title, section, text };
    if (allowPdf && !attachedPdf && asset?.type === 'application/pdf' && buffer.subarray(0, 4).toString() === '%PDF') {
      material.file = { filename: asset.name, file_data: 'data:application/pdf;base64,' + buffer.toString('base64') };
      attachedPdf = true;
    }
    return material;
  }).filter(item => item.text || item.file);
}

export function referenceAnswer(materials, mode) {
  const points = item => item.text.split(/(?<=[.!?])\s+/u).filter(Boolean).slice(0, 2);
  let answer = 'Course reference mode can help with topics covered in your notes. Ask your administrator to enable an AI provider for general questions.';
  if (materials.length) {
    const [primary] = materials;
    if (mode === 'practice') {
      answer = 'Practice · ' + primary.title + '\n\n1. Explain this idea in your own words.\n2. Apply it to a short example.\n3. Describe a common beginner mistake.';
    } else if (mode === 'summary') {
      answer = materials.slice(0, 2).map(item => '**' + item.title + '**\n\n' + points(item).map(point => '- ' + point.slice(0, 320)).join('\n')).join('\n\n');
    } else if (mode === 'examples') {
      const snippet = primary.text.match(/```[^\n]*\n[\s\S]{1,900}?```/)?.[0];
      answer = snippet ? '**' + primary.title + '**\n\n' + snippet
        : 'This lesson has no code snippet in its text. Use these notes to build an example.\n\n' + points(primary).join(' ').slice(0, 620);
    } else {
      answer = materials.slice(0, 2).map(item => '**' + item.title + '**\n\n' + item.text.slice(0, 850)).join('\n\n');
    }
  }
  return { answer, suggestions: [], citations: materials.map(({ lessonId, title }) => ({ lessonId, title })), provider: 'course-search', tokens: 0 };
}
