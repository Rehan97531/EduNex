import { apiUrl } from '../../services/api';
import {useEffect,useState} from 'react';
import {ListPlus,Plus} from 'lucide-react';
import {Dialog} from '../common/Dialog';
import {Empty,ErrorLine,Loading,useAction,useLoad} from '../../common';
import {useApp} from '../../context/AppContext';
import {api} from '../../services/api';

export const playlistApi='/student/playlists';
export const playlistCategories=['JavaScript Learning','React Development','Node.js Tutorials','MongoDB','Web Development','AI and Machine Learning','Programming Practice','Interview Preparation','Personal Learning'];
export function PlaylistEditor({item,defaults={},onSaved,onCancel}) {
  const courses=useLoad('/videos/course-options');
  const action=useAction();
  const [file,setFile]=useState(null);
  const [preview,setPreview]=useState('');
  const [remove,setRemove]=useState(false);
  const [created,setCreated]=useState('');
  useEffect(()=>{
    if(!file){setPreview('');return;}
    const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);
  },[file]);
  function save(event) {
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.currentTarget));
    action.run(async()=>{
      if(file) {
        if(!['image/jpeg','image/png'].includes(file.type)||file.size>512*1024)throw new Error('Choose a PNG or JPEG cover under 512 KB.');
        data.coverData=await new Promise((resolve,reject)=>{
          const reader=new FileReader();reader.onerror=()=>reject(new Error('The cover image could not be read.'));
          reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(file);
        });
        data.coverType=file.type;
      }else if(remove)data.coverData='';
      const current=item?._id||created;
      const record=await api(playlistApi+(current?'/'+current:''),current?'PUT':'POST',{...defaults,...data});
      if(!current)setCreated(record._id);
      onSaved(record._id||current);
    });
  }
  return <form className="stack" onSubmit={save}>
    <label>Playlist name<input name="name" defaultValue={item?.name||defaults.name||''} maxLength={80} required/></label>
    <label>Description<textarea name="description" defaultValue={item?.description||''} maxLength={400} rows={3}/></label>
    <div className="field-grid"><label>Privacy<select aria-label="Privacy" name="privacy" defaultValue={item?.privacy||'private'}><option value="private">Private · only you</option><option value="public">Public · signed-in EduNex users</option></select></label>
      <label>Category<input name="category" list="playlist-category-options" defaultValue={item?.category||''} maxLength={80}/><datalist id="playlist-category-options">{playlistCategories.map(value=><option key={value} value={value}/>)}</datalist></label></div>
    <label>Related course<select name="courseId" defaultValue={item?.courseId||defaults.courseId||''}><option value="">Independent learning</option>{item?.courseId&&!courses.data?.some(course=>course._id===item.courseId)&&<option value={item.courseId}>Current course association</option>}{courses.data?.filter(course=>course.enrolled).map(course=><option key={course._id} value={course._id}>{course.title}</option>)}</select></label>
    <label>Learning topic<input name="topic" defaultValue={item?.topic||defaults.topic||''} maxLength={200}/></label>
    <label>Playlist cover (PNG or JPEG, up to 512 KB)<input type="file" accept="image/png,image/jpeg" onChange={event=>{setFile(event.target.files[0]||null);setRemove(false);}}/></label>
    {(preview||item?.cover)&&!remove&&<img className="playlist-cover-preview" src={preview||apiUrl(item.cover)} alt="Playlist cover preview"/>}
    {(preview||item?.cover)&&<button type="button" className="text-button fit" onClick={()=>{setFile(null);setRemove(true);}}>Use first video thumbnail</button>}
    <div className="row-actions"><button className="button primary" disabled={action.pending}>{action.pending?'Saving playlist…':item?'Save playlist':'Create playlist'}</button><button type="button" className="button subtle" disabled={action.pending} onClick={onCancel}>Cancel</button></div>
    <ErrorLine>{action.error}</ErrorLine>
  </form>;
}
export function AddToPlaylist({video,learningId,topic}) {
  const {user}=useApp();
  const [open,setOpen]=useState(false);
  if(user?.role!=='student')return null;
  return <><button type="button" className="button subtle fit" aria-haspopup="dialog" onClick={()=>setOpen(true)}><ListPlus size={16}/> Add to Playlist</button>
    {open&&<Dialog title="Add to playlists" onClose={()=>setOpen(false)}><PlaylistSelection video={video} learningId={learningId} topic={topic}/></Dialog>}</>;
}
function PlaylistSelection({video,learningId,topic}) {
  const list=useLoad(playlistApi);
  const [selected,setSelected]=useState([]);
  const [creating,setCreating]=useState(false);
  const [message,setMessage]=useState('');
  const action=useAction();
  if(creating)return <PlaylistEditor defaults={{...(learningId&&{learningId}),...(topic&&{topic:topic.slice(0,200)})}} onSaved={id=>{setCreating(false);setSelected(previous=>[...previous,id]);list.reload();}} onCancel={()=>setCreating(false)}/>;
  return <div className="stack"><p>{video.title}</p>
    <button type="button" className="button subtle fit" onClick={()=>setCreating(true)}><Plus size={16}/> Create New Playlist</button>
    {!list.data?<Loading error={list.error}/>:list.data.length?<fieldset className="stack"><legend>Select playlists</legend>{list.data.map(item=>{
      const contains=item.videoIds.includes(video.id);
      return <label className="choice" key={item._id}><input type="checkbox" disabled={contains||action.pending} checked={contains||selected.includes(item._id)} onChange={event=>setSelected(previous=>event.target.checked?[...previous,item._id]:previous.filter(id=>id!==item._id))}/>{item.name}{contains?' · Already added':''}</label>;
    })}</fieldset>:<Empty>Create a playlist to organize this video.</Empty>}
    <button type="button" className="button primary fit" disabled={action.pending||!selected.length} onClick={()=>action.run(async()=>{
      setMessage('');
      for(const id of selected) {
        await api(playlistApi+'/'+id+'/videos','POST',{videoId:video.id,...(learningId&&{learningId})});
        setSelected(previous=>previous.filter(value=>value!==id));
      }
      setMessage('Video added to selected playlists.');list.reload();
    })}>{action.pending?'Adding video…':'Add to selected playlists'}</button>
    {message&&<p role="status" className="notice success">{message}</p>}<ErrorLine>{action.error}</ErrorLine>
  </div>;
}
