import test from 'node:test';
import assert from 'node:assert/strict';
import {videoSearchQueries,channelNameKey,hasSearchRelevance} from '../shared/video-search.js';
test('search queries preserve any course context and simplify compound topics',()=>{
  const queries=videoSearchQueries({topic:'Typography, color and focus states',courseTitle:'CSS Complete Course'});
  assert.equal(queries[0],'CSS Typography color and focus states');
  assert.ok(queries.some(query=>query==='CSS Typography tutorial'));
  assert.equal(videoSearchQueries({topic:'Neural network training',courseTitle:'AI Engineering Course'})[0],'AI Engineering Neural network training');
  assert.equal(channelNameKey('Code With Harry'),channelNameKey('CODEWITHHARRY'));
  assert.equal(hasSearchRelevance({title:'CSS Typography',description:''},queries[0]),true);
  assert.equal(hasSearchRelevance({title:'Unrelated cooking recipes',description:''},queries[0]),false);
});
