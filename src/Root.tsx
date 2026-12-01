import {Composition} from 'remotion';
import {Starter} from './Starter';

export const Root = () => (
  <Composition
    id="Starter"
    component={Starter}
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={180}
  />
);
