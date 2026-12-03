import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import { date, Loading, useLoad } from '../../common';

export function Certificate() {
  const [code, setCode] = useState('');
  const { code: lookup } = useParams();
  const navigate = useNavigate();
  const { data, error } = useLoad(lookup ? '/certificates/' + encodeURIComponent(lookup) : null);
  return <section className="surface auth-card cert"><BadgeCheck size={40}/><h1>Verify a certificate</h1><form className="stack" onSubmit={e => { e.preventDefault(); navigate('/certificates/' + encodeURIComponent(code.trim())); }}><label>Verification code<input value={code} onChange={e => setCode(e.target.value)} required maxLength={40}/></label><button className="button primary">Verify certificate</button></form>{lookup && (data ? <div className="notice"><strong>{data.holder}</strong><p>Completed {data.course} on {date(data.issuedAt)}.</p>{data.instructor && <p>Instructor · {data.instructor}</p>}<p className="break-word">{data.code}</p></div> : <Loading error={error}/>)}</section>;
}
