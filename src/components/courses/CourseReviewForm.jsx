import {useId,useState} from 'react';
import {Star} from 'lucide-react';
import {ErrorLine,useAction} from '../../common';
import {api} from '../../services/api';

export function CourseRating({rating=0,count=0}) {
  const value=count?Number(rating):0;
  return <div className="course-review-summary" role="img" aria-label={count?value.toFixed(1)+' out of 5 from '+count+' ratings':'No ratings yet'}>
    <span className="course-review-stars" aria-hidden="true">{[1,2,3,4,5].map(star=><Star key={star} size={15} className={star<=Math.round(value)?'filled':''}/>)}</span>
    <span>{count?value.toFixed(1)+' ('+count+(count===1?' rating)':' ratings)'):'No ratings yet'}</span>
  </div>;
}
export function CourseReviewForm({course,onSaved}) {
  const action=useAction();
  const [rating,setRating]=useState(course.ownReview?.rating||5);
  const [saved,setSaved]=useState(false);
  const group=useId();
  return <form className="stack review-form" onSubmit={event=>{
    event.preventDefault();
    action.run(async()=>{
      setSaved(false);
      await api('/catalog/'+course._id+'/reviews','PUT',{rating});
      setSaved(true);
      onSaved?.();
    });
  }}>
    <fieldset className="review-star-field"><legend>Your rating</legend><div className="review-star-options">
      {[1,2,3,4,5].map(value=><label key={value} className={value<=rating?'chosen':''} title={value+(value===1?' star':' stars')}>
        <input className="sr-only" type="radio" name={group} value={value} checked={rating===value} onChange={()=>setRating(value)} aria-label={value+(value===1?' star':' stars')}/>
        <Star size={29} aria-hidden="true"/>
      </label>)}
      <span aria-hidden="true">{rating} / 5</span>
    </div></fieldset>
    <button className="button primary fit" disabled={action.pending}>{action.pending?'Saving rating…':'Save rating'}</button>
    {saved&&<span role="status">Rating saved.</span>}<ErrorLine>{action.error}</ErrorLine>
  </form>;
}
