import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

const Scheme = createContext<string | undefined>(undefined);

function Group({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

export { Group as Row, Group as Column, Group as Text };

export const Spacer = () => null;

export function Host(props: { colorScheme: string; children: ReactNode }) {
  return <Scheme value={props.colorScheme}>{props.children}</Scheme>;
}

export function Picker(props: {
  selectedValue: string;
  onValueChange: (value: string) => void;
  enabled: boolean;
  testID: string;
  children: ReactNode;
}) {
  return (
    <select
      id={props.testID}
      value={props.selectedValue}
      disabled={!props.enabled}
      data-scheme={useContext(Scheme)}
      onChange={(event) => props.onValueChange(event.target.value)}
    >
      {props.children}
    </select>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return <option value={value}>{label}</option>;
}

Picker.Item = Item;

export function Button(props: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <button disabled={props.disabled} onClick={props.onPress}>
      {props.label}
    </button>
  );
}
