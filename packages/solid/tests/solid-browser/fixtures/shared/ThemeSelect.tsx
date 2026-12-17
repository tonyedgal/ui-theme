import { createSignal, onSettled } from 'solid-js';

const title = (value: string) => value[0]!.toUpperCase() + value.slice(1);

export function ThemeSelect(props: {
  label: string;
  value: string;
  options: readonly string[];
  disabled?: boolean;
  onSelect: (value: string, element: HTMLElement) => void;
}) {
  const [open, setOpen] = createSignal(false);
  // the label gives the same id on the server and in the browser
  const id = `select-${props.label.toLowerCase().replaceAll(' ', '-')}`;
  let trigger: HTMLButtonElement | undefined;

  onSettled(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('keydown', close);

    return () => document.removeEventListener('keydown', close);
  });

  const choose = (option: string) => {
    setOpen(false);

    if (trigger) props.onSelect(option, trigger);
  };

  return (
    <div class="select">
      <button
        ref={(element) => (trigger = element)}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-label={props.label}
        aria-expanded={String(open())}
        aria-controls={id}
        disabled={props.disabled}
        onClick={() => setOpen(!open())}
      >
        {title(props.value)}
      </button>
      {open() ? (
        <ul id={id} role="listbox">
          {props.options.map((option) => (
            <li
              role="option"
              aria-selected={String(option === props.value)}
              onClick={() => choose(option)}
            >
              {title(option)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
