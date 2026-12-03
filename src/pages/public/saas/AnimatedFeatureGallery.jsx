import { InfiniteMarquee } from './InfiniteMarquee';

export function AnimatedFeatureGallery({ features }) {
  return <InfiniteMarquee label="LMS features" direction="left" seconds={28} className="en-feature-marquee">
    {features.map(({ id, label, icon: Icon }) => <li key={id} className="en-feature-chip">
      <Icon size={18} aria-hidden="true"/>{label}
    </li>)}
  </InfiniteMarquee>;
}
