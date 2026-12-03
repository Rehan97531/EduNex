import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react';
import { Empty, Loading } from '../../common';
import { CourseCard } from '../../components/courses/CourseCard';
import { useCourseBookmarks } from '../../hooks/useCourseBookmarks';
import { useLoad } from '../../hooks/useRequest';

export function Explore() {
  const [params, setParams] = useSearchParams();
  const searchInput = useRef(null);
  const { saved, toggle, message } = useCourseBookmarks();
  const query = params.get('q') || '';
  const [search, setSearch] = useState(query);
  const [mobileFilters, setMobileFilters] = useState(false);
  const result = useLoad('/catalog?' + params);
  const directory = useLoad('/catalog');
  const facets = directory.data || result.data;
  useEffect(() => setSearch(query), [query]);
  function set(key, value) {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value); else next.delete(key);
    setParams(next);
  }
  const options = (key, title, choices) => <label>{title}<select aria-label={title} value={params.get(key) || ''} onChange={e => set(key, e.target.value)}><option value="">Any</option>{choices.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>;
  const activeFilters = Object.entries({ instructorId:'Instructor',q:'Search',category:'Category',level:'Level',price:'Price',rating:'Rating',duration:'Duration',language:'Language',sort:'Sort' }).filter(([key]) => params.get(key));
  const data = result.data;
  const scopedInstructor = params.get('instructorId');
  const instructorName = scopedInstructor && data?.items[0]?.instructor;
  const featured = !String(params) ? (data?.items || []).filter(course => course.featured) : [];
  const displayed = featured.length ? data.items.filter(course => !course.featured) : data?.items;
  return <>
    <section className="workspace-feature marketplace-banner"><div><h1>{instructorName ? "Courses by " + instructorName : scopedInstructor ? "Instructor courses" : "Explore courses"}</h1><p>Find a skill to practice and preview a lesson before enrolling.</p>{scopedInstructor && <Link className="text-link" to="/instructors">Back to instructors</Link>}</div></section>
    <div className="explore-layout">
      <button className="button subtle filters-mobile" aria-expanded={mobileFilters} onClick={() => setMobileFilters(!mobileFilters)}><SlidersHorizontal size={17}/>Filters <ChevronDown size={16}/></button>
      <aside className={'surface panel explore-filters' + (mobileFilters ? ' open' : '')}><div className="section-heading"><h2>Filters</h2><button className="text-button" onClick={() => { setSearch(''); setParams({}); }}>Clear</button></div>
        {options('category', 'Category', (facets?.categories || []).map(name => [name, name]))}
        {options('level', 'Skill level', ['Beginner', 'Intermediate', 'Advanced'].map(name => [name, name]))}
        {options('price', 'Price', [['free', 'Free'], ['paid', 'Paid']])}
        {options('rating', 'Rating', [['4.5', '4.5 stars and up'], ['4', '4 stars and up'], ['3', '3 stars and up']])}
        {options('duration', 'Duration', [['60', 'Up to 1 hour'], ['90', 'Up to 90 minutes'], ['120', 'Up to 2 hours']])}
        {options('language', 'Language', (facets?.languages || []).map(name => [name, name]))}
      </aside>
      <section className="stack"><form className="searchbox catalog-search" role="search" onSubmit={e => { e.preventDefault(); set('q', search.trim()); }}><Search size={19}/><input ref={searchInput} aria-label="Search courses" value={search} onChange={e => { setSearch(e.target.value); if (!e.target.value) set('q', ''); }} maxLength={100} placeholder="Search courses, skills, and topics"/><button className="button primary" type="submit">Search</button></form>
        {activeFilters.length > 0 && <div className="active-filter-list" aria-label="Active catalog filters">{activeFilters.map(([key,label]) => <button type="button" className="button subtle" key={key} onClick={() => { set(key,''); searchInput.current?.focus(); }} aria-label={'Remove ' + label + ' filter'}>{label}: {key === 'instructorId' ? (instructorName || 'Selected instructor') : params.get(key)} <span aria-hidden="true">×</span></button>)}<button type="button" className="text-button" onClick={() => { setSearch(''); setParams({}); searchInput.current?.focus(); }}>Clear all</button></div>}
        <div className="section-heading"><p aria-live="polite">{data ? data.total + (data.total === 1 ? ' course' : ' courses') : 'Courses'}</p><label className="sort-label">Sort by<select aria-label="Sort by" value={params.get('sort') || ''} onChange={e => set('sort', e.target.value)}><option value="">Featured</option><option value="newest">Newest</option><option value="popular">Most popular</option><option value="rating">Highest rated</option><option value="price">Price low to high</option><option value="price-desc">Price high to low</option></select></label></div>
        {message && <p role="alert">{message}</p>}
        {!data ? <Loading error={result.error}/> : data.items.length ? <>
          {featured.length > 0 && <section className="stack"><h2>Featured courses</h2><div className="course-grid explore-grid">{featured.map(course => <CourseCard key={course._id} course={course} showActions bookmarked={saved.has(course._id)} onBookmark={toggle}/>)}</div></section>}
          {displayed.length > 0 && <section className="stack">{featured.length > 0 && <h2>More courses</h2>}<div className="course-grid explore-grid">{displayed.map(course => <CourseCard key={course._id} course={course} showActions bookmarked={saved.has(course._id)} onBookmark={toggle}/>)}</div></section>}
        </> : <Empty>{directory.data?.total === 0 ? 'The live catalog has no published courses yet.' : 'No courses match these filters.'}</Empty>}
        {data?.total > 12 && <div className="pager"><button className="button subtle" disabled={data.page <= 1} onClick={() => set('page', data.page - 1)}>Previous</button><span>Page {data.page} of {Math.ceil(data.total / 12)}</span><button className="button subtle" disabled={data.page * 12 >= data.total} onClick={() => set('page', data.page + 1)}>Next</button></div>}
      </section>
    </div>
  </>;
}
