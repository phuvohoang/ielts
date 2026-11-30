import {
  createContext,
  useContext,
  useId,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { VStack } from "@astryxdesign/core/VStack";
import { textLabel } from "../astryx/utils";
const Context = createContext({
  value: "",
  change: (_v: string) => {},
  id: "",
});
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  children,
  className,
  ...props
}: Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}) {
  const [local, setLocal] = useState(defaultValue ?? ""),
    id = useId();
  return (
    <Context.Provider
      value={{
        value: value ?? local,
        change: (v) => {
          setLocal(v);
          onValueChange?.(v);
        },
        id,
      }}
    >
      <VStack {...props} gap={4} className={className}>
        {children}
      </VStack>
    </Context.Provider>
  );
}
export function TabsList({
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { variant?: string }) {
  const c = useContext(Context);
  return (
    <TabList {...props} role="tablist" value={c.value} onChange={c.change}>
      {children}
    </TabList>
  );
}
export function TabsTrigger({
  value,
  children,
  ...props
}: HTMLAttributes<HTMLButtonElement> & { value: string; children: ReactNode }) {
  const c = useContext(Context);
  return (
    <Tab
      {...props}
      id={`${c.id}-tab-${value}`}
      value={value}
      panelId={`${c.id}-panel-${value}`}
      label={textLabel(children)}
    />
  );
}
export function TabsContent({
  value,
  children,
  forceMount,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { value: string; forceMount?: boolean }) {
  const c = useContext(Context),
    active = value === c.value;
  if (!active && !forceMount) return null;
  return (
    <VStack
      {...props}
      as="section"
      gap={4}
      role="tabpanel"
      id={`${c.id}-panel-${value}`}
      aria-labelledby={`${c.id}-tab-${value}`}
      hidden={!active}
      data-state={active ? "active" : "inactive"}
      tabIndex={0}
      className={className}
    >
      {children}
    </VStack>
  );
}
