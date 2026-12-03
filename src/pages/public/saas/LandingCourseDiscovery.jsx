import { useRef, useState } from 'react';
import { useStaggeredReveal } from './LandingMotion';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { CourseCard } from '../../../components/courses/CourseCard';
import { useCourseBookmarks } from '../../../hooks/useCourseBookmarks';
import { useLoad } from '../../../hooks/useRequest';

export function LandingCourseDiscovery() {
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [knownCategories, setKnownCategories] = useState([]);
  const params = new URLSearchParams();
  if (search) params.set('q', search);
  if (category) params.set('category', category);
  const query = params.toString();
  const { data, error, reload } = useLoad(query ? '/catalog?' + query : '/catalog');
  const { saved, toggle, message } = useCourseBookmarks();
  const categories = data?.categories || knownCategories;
  const courses = data?.items?.slice(0, 3) || [];
  const results = useRef(null);
  useStaggeredReveal(results, data, '.el-catalog-item');

  function submit(event) {
    event.preventDefault();
    setKnownCategories(categories);
    setSearch(draft.trim());
  }

  function reset() {
    setDraft('');
    setSearch('');
    setCategory('');
  }

  return <>
    <form className="el-catalog-controls" role="search" aria-label="Find a published course" onSubmit={submit}>
      <label>Search courses<input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Search courses, skills, and topics" maxLength={100}/></label>
      <label>Category<select value={category} onChange={event => {
        setKnownCategories(categories);
        setCategory(event.target.value);
      }}><option value="">All categories</option>{categories.map(name => <option key={name}>{name}</option>)}</select></label>
      <button className="sm-button sm-button-primary" type="submit"><Search size={17} aria-hidden="true"/> Search</button>
      <button className="sm-button sm-button-secondary" type="button" onClick={reset} disabled={!draft && !category && !search}>Reset</button>
    </form>
    {message && <p role="alert">{message}</p>}
    <div className="el-catalog-results" ref={results} aria-busy={!data && !error}>
      {error ? <p role="status">Courses are temporarily unavailable. <button type="button" className="sm-text-link el-inline-button" onClick={reload}>Try again</button></p> :
        !data ? <p role="status">Loading published courses…</p> :
        courses.length ? <>
          <p role="status">{data.total} {data.total === 1 ? 'course' : 'courses'} found. Bookmarks are saved in this browser.</p>
          <div className="el-catalog-grid">{courses.map(course => <div className="el-catalog-item" key={course._id}>
            <CourseCard course={course} showActions bookmarked={saved.has(course._id)} onBookmark={toggle}/>
          </div>)}</div>
        </> : <p role="status">{query ? 'No courses match these filters.' : 'No published courses are available yet.'}</p>}
    </div>
    <Link className="sm-text-link" to={query ? '/explore?' + query : '/explore'}>Browse the full course catalog <ArrowUpRight size={17} aria-hidden="true"/></Link>
  </>;
}
