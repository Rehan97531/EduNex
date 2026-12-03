import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ScrollReveal } from '../motion/Motion';

export function SeriesChart({ data, labels, series, height = 210, value = n => n }) {
  return <ScrollReveal as="div" className="chart-area vd-chart-area en-chart-reveal">
    <ResponsiveContainer width="100%" height={height} minWidth={0}>
      <BarChart data={data} margin={{ top: 6, right: 10, bottom: 5, left: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="0"/>
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }}/>
        <YAxis width={43} tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickFormatter={value}/>
        <Tooltip cursor={{ fill: 'var(--violet)' }} contentStyle={{ background: 'var(--white)', borderColor: 'var(--line)', borderRadius: 10, color: 'var(--base)', maxWidth: 'min(16rem,70vw)', whiteSpace: 'normal' }} itemStyle={{ color: 'var(--base)' }} labelStyle={{ color: 'var(--muted)' }} formatter={value}/>
        {series.map(item => <Bar key={item.key} dataKey={item.key} name={item.name} fill={item.color} radius={[8, 8, 0, 0]} maxBarSize={34} minPointSize={1} isAnimationActive={false}/>)}
      </BarChart>
    </ResponsiveContainer>
    {labels && <div className="chart-legend">{series.map(item => <span key={item.key}><i style={{ backgroundColor: item.color }}/>{item.name}</span>)}</div>}
    <details className="chart-values"><summary>View chart data</summary><table><thead><tr><th scope="col">Period</th>{series.map(item => <th key={item.key} scope="col">{item.name}</th>)}</tr></thead><tbody>{data.map((row, index) => <tr key={row.label + index}><th scope="row">{row.label}</th>{series.map(item => <td key={item.key}>{value(row[item.key] || 0)}</td>)}</tr>)}</tbody></table></details>
  </ScrollReveal>;
}
export function ProgressChart({ items }) {
  const data = [
    { name: 'Completed', value: items.filter(c => c.percent === 100).length, color: 'var(--emerald)' },
    { name: 'In progress', value: items.filter(c => c.percent < 100 && (c.completedCount || c.lastAt)).length, color: 'var(--chart-purple)' },
    { name: 'Not started', value: items.filter(c => c.percent < 100 && !c.completedCount && !c.lastAt).length, color: 'var(--chart-gray)' },
  ];
  return <div className="donut-layout"><div className="donut-chart" aria-hidden="true"><ResponsiveContainer height={184} width="100%" minWidth={0}><PieChart><Pie data={items.length ? data : [{ value: 1, color: 'var(--chart-gray)' }]} dataKey="value" innerRadius={58} outerRadius={78} paddingAngle={items.length ? 3 : 0} stroke="none" isAnimationActive={false}>{(items.length ? data : [{ color: 'var(--chart-gray)' }]).map((item, i) => <Cell key={i} fill={item.color}/>)}</Pie></PieChart></ResponsiveContainer><div><strong>{items.length}</strong><small>Courses</small></div></div>
    <ul className="chart-key">{data.map(point => <li key={point.name}><span><i style={{ backgroundColor: point.color }}/>{point.name}</span><strong>{point.value}</strong></li>)}</ul>
  </div>;
}
