import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, GraduationCap } from 'lucide-react';
import furqanPortrait from '../../assets/instructors/furqan-sample.jpg';
import hamzaPortrait from '../../assets/instructors/hamza-sample.jpg';
import saimPortrait from '../../assets/instructors/saim-sample.jpg';
import facultyPortrait from '../../assets/instructors/faculty-sample.jpg';
import { previewInstructors } from '../../data/catalogPreviews';
import { useApp } from '../../context/AppContext';
import { Empty, Loading, PageTitle } from '../../common';
import { Avatar } from '../../components/common/Avatar';
import { CourseCard } from '../../components/courses/CourseCard';
import { CourseRating } from '../../components/courses/CourseReviewForm';
import { useLoad } from '../../hooks/useRequest';

const profilePath = id => '/instructors/' + encodeURIComponent(id);
const catalogPath = id => '/explore?' + new URLSearchParams({ instructorId: id });
const portraits = { furqan: furqanPortrait, hamza: hamzaPortrait, saim: saimPortrait, faculty: facultyPortrait };

export function InstructorPages({ data, setPage }) {
  if (data.pages <= 1 && data.page <= 1) return null;
  return <nav className="pager" aria-label="Result pages">
    <button type="button" className="button subtle" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>Previous</button>
    <span>Page {data.page} of {data.pages}</span>
    <button type="button" className="button subtle" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>Next</button>
  </nav>;
}

export function InstructorCards({ preview = false }) {
  const [page, setPage] = useState(1);
  const { user } = useApp();
  const { data, error, reload } = useLoad('/catalog/instructors?view=cards&page=' + page + (preview ? '&preview=1' : ''));

  const showingPreviews = data?.items.length === 0 && data.page === 1;
  const items = showingPreviews ? previewInstructors : data?.items;

  return <div className="stack">
    {!preview && user?.role === 'instructor' && <Link className="button subtle fit" to="/studio/public-profile">Add or edit my instructor card</Link>}
    {!data ? <><Loading error={error}/>{error && <button className="button subtle fit" onClick={reload}>Try again</button>}</> :
      items.length ? <>
        {showingPreviews && <p>Sample instructor profiles. Public instructor profiles will appear here as they are published.</p>}
        <div className="course-grid marketplace-cards">
          {items.map(instructor => <InstructorCard key={instructor.id} instructor={instructor} previewProfile={showingPreviews}/>)}
        </div>
      </> : <Empty>No instructors are listed on this page.</Empty>}
    {data && (preview
      ? data.pages > 1 && <Link className="text-link fit" to="/instructors">View all instructors <ArrowRight size={16} aria-hidden="true"/></Link>
      : <InstructorPages data={data} setPage={setPage}/>)}
  </div>;
}

function InstructorCard({ instructor, previewProfile = false }) {
  const { id, name, publicProfile, courseCount, headline, experience, bio, photo, sample } = instructor;
  const illustration = portraits[sample?.portrait || instructor.portrait];
  const portrait = photo || illustration;
  const photoAlt = photo ? '' : instructor.portrait === 'faculty' ? 'Illustration of a faculty team' : 'Illustrative instructor portrait';
  const action = previewProfile ? 'View sample profile' : publicProfile ? 'Explore profile' : 'Browse courses';
  const destination = previewProfile || publicProfile ? profilePath(id) : courseCount > 0 ? catalogPath(id) : null;
  return <article className="course-card visual-course-card marketplace-card">
    <div className="marketplace-portrait">
      {portrait ? <img src={portrait} alt={photoAlt} width="800" height="450" loading="lazy" decoding="async"/>
        : <GraduationCap size={54} aria-hidden="true"/>}
    </div>
    <div className="card-body">
      <h3>{name}</h3>
      {headline && <strong>{headline}</strong>}
      {bio && <p className="preserve">{bio}</p>}
      {experience ? <p className="preserve"><strong>Teaching experience</strong><br/>{experience}</p>
        : !bio && sample && <p><strong>Sample experience</strong><br/>{sample.experience}</p>}
      <small>{previewProfile ? 'Sample profile' : courseCount ? courseCount + (courseCount === 1 ? ' published course' : ' published courses') : 'No courses published yet'}</small>
      {destination && <Link className="text-link fit" to={destination} aria-label={action + ' for ' + name}>{action} <ArrowRight size={16} aria-hidden="true"/></Link>}
    </div>
  </article>;
}

export function InstructorMarketplace() {
  return <><PageTitle title="Explore Our Instructors" text="Meet the instructors and explore their published courses and services."/><InstructorCards/></>;
}

export function InstructorProfile() {
  const { instructorId } = useParams();
  const sample = previewInstructors.find(instructor => instructor.id === instructorId);
  if (sample) return <>
    <Link className="text-link breadcrumb" to="/instructors">Back to instructors</Link>
    <section className="surface panel stack">
      <Avatar name={sample.name} src={portraits[sample.portrait]} size="large"/>
      <PageTitle label="Sample profile" title={sample.name} text={sample.headline}/>
      <p>{sample.bio}</p>
      <Link className="text-link fit" to="/explore">Browse the live course catalog <ArrowRight size={16} aria-hidden="true"/></Link>
    </section>
  </>;
  return <InstructorDetails key={instructorId} id={instructorId}/>;
}

function InstructorDetails({ id }) {
  const [page, setPage] = useState(1);
  const path = profilePath(id);
  const { data, error } = useLoad(path + '?page=' + page);
  const instructor = data?.instructor;
  return <>
    <Link className="text-link breadcrumb" to="/instructors">Back to instructors</Link>
    {!instructor ? <><Loading error={error}/>{error && <Link className="button subtle fit" to={catalogPath(id)}>Browse published courses</Link>}</> : <>
      <section className="surface panel stack">
        <Avatar name={instructor.name} src={instructor.photo || portraits[instructor.portrait]} size="large"/>
        <PageTitle title={instructor.name} text={instructor.headline}/>
        <p className="preserve">{instructor.bio}</p>
        {instructor.experience && <><h2>Teaching experience</h2><p className="preserve">{instructor.experience}</p></>}
        <p><strong>Expertise</strong> · {instructor.expertise}</p>
        <p><strong>Subjects</strong> · {instructor.subjects}</p>
        {instructor.reviewCount > 0 && <CourseRating rating={instructor.rating} count={instructor.reviewCount}/>}
      </section>
      <section className="landing-section">
        <h2>Published courses</h2>
        {data.courses.length ? <div className="course-grid">{data.courses.map(course => <CourseCard key={course._id} course={course} to={path + '/courses/' + encodeURIComponent(course._id)}/>)}</div> : <Empty>This instructor hasn’t published any courses yet.</Empty>}
        <InstructorPages data={data} setPage={setPage}/>
      </section>
      <section className="landing-section">
        <h2>Services</h2>
        {instructor.services.length ? <ul className="surface panel stack">{instructor.services.map((service, index) => <li key={index}>{service}</li>)}</ul> : <p>This instructor hasn’t listed any services yet.</p>}
      </section>
      <section className="landing-section">
        <h2>Student reviews</h2>
        {data.reviews.length ? <div className="category-grid">{data.reviews.map(review => <article className="surface panel stack" key={review._id}>
          <strong>{review.name || 'Student'}</strong><CourseRating rating={review.rating} count={1}/><p className="preserve">{review.comment}</p>
        </article>)}</div> : <p>{instructor.reviewCount ? 'No featured written reviews yet.' : 'No student reviews yet.'}</p>}
      </section>
    </>}
  </>;
}
