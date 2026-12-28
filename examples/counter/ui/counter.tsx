/// <reference types="@modue/plugin-types/ui" />
// The picture of the Counter display. The app calls mount(root, emit) once, and the returned function with
// the first props and after every instance.updateProps(props) of the plugin.
import './counter.css';

interface Props {
  count: number;
}

type Emit = (event: string, data?: unknown) => void;

export default function mount(root: HTMLElement, emit: Emit): (props: Props) => void {
  return (props) =>
    render(
      root,
      // emit sends an event to the plugin: it arrives in registerEventHandler('reset')
      <button className="example-counter" onClick={() => emit('reset')}>
        <span className="example-counter-value">{String(props.count)}</span>
        <span className="example-counter-hint">tap to reset</span>
      </button>,
    );
}
