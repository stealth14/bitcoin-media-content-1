import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';

export const Starter = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 36], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{
      backgroundColor: '#101722',
      color: '#ffffff',
      justifyContent: 'center',
      alignItems: 'center',
      fontFamily: 'Arial, sans-serif',
      textAlign: 'center',
      padding: 90,
    }}>
      <div style={{opacity}}>
        <div style={{fontSize: 92, fontWeight: 700}}>Hello world</div>
        <div style={{fontSize: 48, marginTop: 36, color: '#f5a623'}}>
          SRI Resolution No. NAC-DGERCGC26-00000038
        </div>
      </div>
    </AbsoluteFill>
  );
};
