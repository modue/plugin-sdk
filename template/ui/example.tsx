/// <reference types="@modue/plugin-types/ui" />
// ui/example.tsx: the picture of one display widget. Imported from src/index.ts
// as `import ui from './ui-<widget>'`; tsup.config.ts turns it into a string.
import './example.css';

interface Props {
  label: string;
  level: number; // 0..100
}

type Emit = (event: string, data?: unknown) => void;

function View({ props, emit }: { props: Props; emit: Emit }) {
  return (
    <div className="example-widget">
      <div className="example-label">{props.label}</div>
      <div className="example-bar"><div className="example-fill" style={`width: ${props.level}%`} /></div>
      {/* emit sends an event to the plugin: it arrives in registerEventHandler('toggle') */}
      <button className="example-button" onClick={() => emit('toggle')}>Toggle</button>
    </div>
  );
}

// The app calls mount(root, emit) once and then the returned function with every props update.
export default function mount(root: HTMLElement, emit: Emit): (props: Props) => void {
  return (props) => render(root, <View props={props} emit={emit} />);
}
