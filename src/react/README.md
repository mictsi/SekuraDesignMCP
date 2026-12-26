# @sekura/react

Build with `npm run build:react` and install the generated `dist-react` directory locally or run `npm pack ./dist-react`. React 18–19 is a peer dependency. Load the matching Sekura `sekura.css` separately. These 13 native exports manage their own markup and interactions. Avoid adding automatic enhancement markers to them.

## Fields and actions

```tsx
import { useState } from 'react';
import { Button, TextField } from '@sekura/react';

function NameForm() {
  const [name, setName] = useState('');
  return <form>
    <TextField label="Project name" hint="Visible to your team" name="project"
      value={name} onChange={event => setName(event.target.value)} required />
    <Button type="submit">Save project</Button>
  </form>;
}
```

`TextField`, `Textarea`, `Select`, `Checkbox` and `Switch` require a visible `label`. They accept `hint` and `error`, generate stable IDs with `useId`, and preserve external `aria-describedby` references. Provide an explicit ID for targets of an external error summary. Announce submission errors once through a summary or live region. TextField sizes are `sm`, `md` and `lg`.

Checkbox and Switch support controlled or uncontrolled checked state. Persist changes and roll back failed requests in your application. `Button` defaults to `type="button"`. Its `busy` prop disables activation and keeps the label. Announce progress and outcomes separately.

## Navigation and records

```tsx
import { SideNav, Table, Badge, Card, Alert } from '@sekura/react';

function Reviews() {
  return <>
    <SideNav label="Primary" currentHref="/reviews"
      items={[{ label: 'Projects', href: '/projects', children: [{ label: 'Reviews', href: '/reviews' }] }]}
      openItems={[{ label: 'Atlas billing', href: '/atlas' }]} />
    <Card heading="Service reviews" description="Next review on Friday" href="/reviews"
      actions={<Badge tone="warning">Review</Badge>}>
      <Alert tone="info">Two reviews are due.</Alert>
    </Card>
    <Table caption="Services" density="dense">
      <thead><tr><th scope="col">Name</th><th scope="col">Region</th></tr></thead>
      <tbody><tr><th scope="row">Atlas billing</th><td>North</td></tr></tbody>
    </Table>
  </>;
}
```

Use stable, distinct destination URLs. Pass `currentHref` on route changes. SideNav expands the active branch and keeps its disclosure separate from the destination. The optional open items section omits entries already in navigation. The host supplies responsive shell controls.

Table forwards its ref to the native table and supplies a named scrolling region. Use native table sections and provide sorting or selection state in your application. Use the separate Data grid controller for advanced cell navigation. Card links use the heading as their accessible name. Provide meaningful badge text. Alert defaults to a static message. Use `role="status"` for routine updates or `role="alert"` for urgent dynamic errors.

## Dialog and drawer

```tsx
import { useState } from 'react';
import { Button, Dialog, Drawer } from '@sekura/react';

function ReviewTools() {
  const [editing, setEditing] = useState(false);
  const [details, setDetails] = useState(false);
  return <>
    <Button onClick={() => setDetails(true)}>Inspect</Button>
    <Drawer heading="Service details" open={details} onOpenChange={setDetails}>
      <Button onClick={() => setEditing(true)}>Edit owner</Button>
    </Drawer>
    <Dialog heading="Edit owner" open={editing} onOpenChange={setEditing}>
      Choose a service owner.
    </Dialog>
  </>;
}
```

Dialog uses native modal focus containment. Drawer is a docked, non-modal inspector. Both accept `heading`, `footer`, `closeLabel`, controlled `open` and `onOpenChange`. Escape and Close request dismissal. Keep the opener mounted for focus restoration. Use the separate drawer behaviour for responsive modal transitions. Application code owns validation, permissions, persistence and recovery.
