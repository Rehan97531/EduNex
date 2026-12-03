import { useState } from 'react';
import { api, ErrorLine, Loading } from '../../common';
import { useAction, useLoad } from '../../hooks/useRequest';

export function CategoryCardEditor({ courseId, category }) {
  const path=courseId ? '/studio/'+encodeURIComponent(courseId)+'/category-card' : null;
  const { data, error }=useLoad(path);
  return <section id="builder-category-card" className="surface panel stack">
    <h2>Explore by Category card</h2>
    {!path ? <p>Save this course first to add your own category image and description.</p> :
      !data ? <Loading error={error}/> : <CardForm key={data.category} path={path} courseId={courseId} original={data} category={category}/>}
  </section>;
}

function CardForm({path,courseId,original,category}) {
  const action=useAction();
  const [description,setDescription]=useState(original.description);
  const [current,setCurrent]=useState(original);
  const [remove,setRemove]=useState(false);
  const [saved,setSaved]=useState(false);
  const unsavedCategory=category.trim()!==current.category;

  function save(event) {
    event.preventDefault();
    const form=event.currentTarget;
    const file=new FormData(form).get('cover');
    action.run(async()=>{
      let imageId=remove ? '' : current.imageId;
      if (file?.size) {
        if (file.size>2*1024*1024 || !['image/jpeg','image/png'].includes(file.type)) throw new Error('Choose a JPG or PNG image under 2 MB.');
        const data=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(String(reader.result).split(',')[1]);
          reader.onerror=()=>reject(new Error('Unable to read the category image.'));
          reader.readAsDataURL(file);
        });
        const asset=await api('/studio/assets','POST',{type:file.type, name:file.name,data,forCourseId:courseId});
        imageId=asset._id;
      }
      const record=await api(path,'PUT',{category:current.category,description,imageId});
      setCurrent(record);
      setDescription(record.description);
      setRemove(false);
      setSaved(true);
      form.elements.cover.value='';
    });
  }

  return <form className="stack" onSubmit={save} onChange={()=>setSaved(false)}>
    <p>Card for <strong>{current.category}</strong>. New categories can get automatic artwork after publication. Add your own artwork or description to customize how the category appears.</p>
    {unsavedCategory && <p role="status">Save the course to apply the new category before editing its card.</p>}
    <label>Category description<textarea maxLength={240} rows={2} value={description} onChange={event=>setDescription(event.target.value)} /></label>
    <div className="editor-thumbnail">
      <label>Category image (JPG or PNG, up to 2 MB)<input name="cover" type="file" accept="image/jpeg,image/png"/></label>
      {current.image && !remove && <img src={current.image} alt="Saved category artwork" />}
    </div>
    {current.image && <button type="button" className="text-button fit" onClick={()=>{setRemove(value=>!value);setSaved(false);}}>{remove?'Keep custom image':'Use automatic artwork'}</button>}
    <button className="button primary fit" disabled={action.pending||unsavedCategory}>{action.pending?'Saving category card…':'Save category card'}</button>
    <ErrorLine>{action.error}</ErrorLine>
    {saved && <p role="status">Category card saved.</p>}
  </form>;
}
