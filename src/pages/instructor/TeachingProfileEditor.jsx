import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorLine, Loading, PageTitle } from '../../common';
import { Avatar } from '../../components/common/Avatar';
import { useApp } from '../../context/AppContext';
import { useAction, useLoad } from '../../hooks/useRequest';
import { api } from '../../services/api';
import { notifyCourseChange } from '../../services/courseUpdates';
import { imageData } from '../../services/demoFiles';

const statusText = {
  draft: 'Private draft',
  pending: 'Ready for your confirmation',
  published: 'Published',
  approved: 'Published',
  rejected: 'Unpublished',
};

export function TeachingProfilePage() {
  const {user} = useApp();
  return <><PageTitle title="Public profile and services"><Link className="button subtle" to="/instructors">View instructor cards</Link></PageTitle><TeachingProfileEditor user={user}/></>;
}

export function TeachingProfileEditor({user}) {
  const {data,error}=useLoad('/me/teaching-profile');
  return !data ? <section className="surface panel"><h2>Public teaching profile</h2><Loading error={error}/></section> : <TeachingProfileForm user={user} profile={data}/>;
}

function TeachingProfileForm({user,profile}) {
  const [photo,setPhoto]=useState(profile.photo);
  const [status,setStatus]=useState(profile.status);
  const [visible,setVisible]=useState(profile.visible && ['published','approved'].includes(profile.status));
  const [notice,setNotice]=useState('');
  const action=useAction();
  return <section className="surface panel stack" id="teaching-services">
    <h2>Public teaching profile</h2>
    <p>Confirm when your profile is complete to publish it directly to the instructor directory.</p>
    <strong>Status · {statusText[status]}</strong>
    <div className="profile-photo">
      <Avatar name={user.name} src={photo} size="large"/>
      <label className="button subtle message-file">Choose public photo<input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose public instructor photo"
        onChange={event=>{const file=event.target.files[0];if(file)action.run(async()=>{setPhoto(await imageData(file,320));setNotice('');});}}/></label>
      {photo&&<button type="button" className="text-button" onClick={()=>{setPhoto('');setNotice('');}}>Remove photo</button>}
    </div>
    <form className="stack" onChange={()=>setNotice('')} onSubmit={event=>{
      event.preventDefault();
      const fields=new FormData(event.currentTarget);
      action.run(async()=>{
        const services=String(fields.get('services')).split(/\r?\n/).map(item=>item.trim()).filter(Boolean);
        const result=await api('/me/teaching-profile','PUT',{...Object.fromEntries(fields),photo,visible,confirmPublish:visible,services});
        setStatus(result.status);
        notifyCourseChange();
        setNotice(result.status==='published' ? 'Your public profile and instructor card are live.' : 'Private draft saved.');
      });
    }}>
      <label>Public display name<input name="displayName" maxLength={80} defaultValue={profile.displayName}/></label>
      <label>Professional headline<input required={visible} name="headline" maxLength={100} defaultValue={profile.headline}/></label>
      <label>Short biography<textarea required={visible} name="bio" maxLength={500} defaultValue={profile.bio}/></label>
      <label>Teaching expertise<input required={visible} name="expertise" maxLength={180} defaultValue={profile.expertise}/></label>
      <label>Teaching subjects<input required={visible} name="subjects" maxLength={180} defaultValue={profile.subjects}/></label>
      <label>Teaching experience<textarea name="experience" maxLength={400} defaultValue={profile.experience} placeholder="Describe your relevant teaching experience."/></label>
      <label>Public services<textarea name="services" maxLength={845} defaultValue={profile.services.join('\n')} aria-describedby="teaching-services-help"/></label>
      <small id="teaching-services-help">One service per line. Up to six services, 140 characters each.</small>
      <label className="inline-icon"><input type="checkbox" checked={visible} onChange={event=>setVisible(event.target.checked)}/> I confirm my profile is complete and ready to publish</label>
      <div className="row-actions"><button className="button primary" disabled={action.pending}>{visible?'Publish profile':'Save private draft'}</button>{['published','approved'].includes(status)&&<Link className="text-link" to={'/instructors/'+encodeURIComponent(user._id)}>View public profile</Link>}</div>
      <p role="status">{notice}</p>
    </form><ErrorLine>{action.error}</ErrorLine>
  </section>;
}
