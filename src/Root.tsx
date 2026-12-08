import {Composition} from 'remotion';
import {Explainer, durationInFrames} from './Explainer';

export const Root = () => (
  <Composition
    id="Starter"
    component={Explainer}
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={durationInFrames}
  />
);
