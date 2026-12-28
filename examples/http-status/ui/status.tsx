/// <reference types="@modue/plugin-types/ui" />
// The picture of the Web status display. The app calls mount(root, emit) once, and the returned function
// with the first props and after every instance.updateProps(props) of the plugin.
import './status.css';

interface Props {
  state: 'up' | 'down' | 'unset';
  host: string;
  detail: string;
}

type Emit = (event: string, data?: unknown) => void;

export default function mount(root: HTMLElement, emit: Emit): (props: Props) => void {
  return (props) =>
    render(
      root,
      // emit sends an event to the plugin: it arrives in registerEventHandler('refresh')
      <button className="example-status" onClick={() => emit('refresh')}>
        <span className={`example-status-dot example-status-${props.state}`} />
        <span className="example-status-text">
          <span className="example-status-host">{props.host || 'Web status'}</span>
          <span className="example-status-detail">{props.detail}</span>
        </span>
      </button>,
    );
}
