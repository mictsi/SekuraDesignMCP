import { forwardRef, useId, useRef, useEffect, useState, useImperativeHandle, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from 'react';

const classes = (...names: (string | undefined | false)[]) => names.filter(Boolean).join(' ');
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  busy?: boolean;
}
/** Native disabled and busy semantics block both keyboard and pointer activation. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = 'primary', size = 'md', busy = false, disabled, type = 'button', className, children, ...props }, ref) {
  return <button {...props} ref={ref} type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={classes('sk-button', `sk-button--${variant}`, size !== 'md' && `sk-button--${size}`, className)}>{children}</button>;
});
export interface FieldProps { label: ReactNode; hint?: ReactNode; error?: ReactNode; }
function useField(id: string | undefined, describedBy: string | undefined, hint: ReactNode, error: ReactNode) {
  const generated = useId(); const fieldId = id || `sk-${generated}`;
  return { id: fieldId, hintId: `${fieldId}-hint`, errorId: `${fieldId}-error`, describedBy: classes(describedBy, !!hint && `${fieldId}-hint`, !!error && `${fieldId}-error`) || undefined };
}
function Frame({ label, hint, error, ids, children }: FieldProps & { ids: ReturnType<typeof useField>; children: ReactNode }) {
  return <div className="sk-field"><label className="sk-field__label" htmlFor={ids.id}>{label}</label>{hint && <p id={ids.hintId} className="sk-field__hint">{hint}</p>}{children}{error && <p id={ids.errorId} className="sk-field__error">{error}</p>}</div>;
}
export type TextFieldProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & { size?: 'sm' | 'md' | 'lg' };
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({ label, hint, error, id, size = 'md', className, 'aria-describedby': describedBy, ...props }, ref) {
  const ids = useField(id, describedBy, hint, error);
  return <Frame {...{ label, hint, error, ids }}><input {...props} ref={ref} id={ids.id} aria-describedby={ids.describedBy} aria-invalid={error ? true : props['aria-invalid']} className={classes('sk-input', 'sk-field__control', size !== 'md' && `sk-input--${size}`, className)} /></Frame>;
});
export type TextareaProps = FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>;
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, hint, error, id, className, 'aria-describedby': describedBy, ...props }, ref) {
  const ids = useField(id, describedBy, hint, error);
  return <Frame {...{ label, hint, error, ids }}><textarea {...props} ref={ref} id={ids.id} aria-describedby={ids.describedBy} aria-invalid={error ? true : props['aria-invalid']} className={classes('sk-textarea', 'sk-field__control', className)} /></Frame>;
});
export type SelectProps = FieldProps & SelectHTMLAttributes<HTMLSelectElement>;
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, hint, error, id, className, 'aria-describedby': describedBy, children, ...props }, ref) {
  const ids = useField(id, describedBy, hint, error);
  return <Frame {...{ label, hint, error, ids }}><select {...props} ref={ref} id={ids.id} aria-describedby={ids.describedBy} aria-invalid={error ? true : props['aria-invalid']} className={classes('sk-select', 'sk-field__control', className)}>{children}</select></Frame>;
});
export type CheckboxProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'>;
function Check({ label, hint, error, id, className, role, 'aria-describedby': describedBy, ...props }: CheckboxProps, ref: React.ForwardedRef<HTMLInputElement>) {
  const ids = useField(id, describedBy, hint, error); const base = role === 'switch' ? 'sk-switch' : 'sk-checkbox';
  return <div className="sk-field"><label className={classes(base, className)}><input {...props} type="checkbox" role={role} ref={ref} id={ids.id} aria-describedby={ids.describedBy} aria-invalid={error ? true : props['aria-invalid']} className={`${base}__input`} /><span className={`${base}__${role === 'switch' ? 'track' : 'box'}`} aria-hidden="true">{role === 'switch' && <span className="sk-switch__thumb" />}</span><span className={`${base}__content`}>{label}</span></label>{hint && <p className="sk-field__hint" id={ids.hintId}>{hint}</p>}{error && <p className="sk-field__error" id={ids.errorId}>{error}</p>}</div>;
}
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(props, ref) { return Check({ ...props, role: undefined }, ref); });
export const Switch = forwardRef<HTMLInputElement, CheckboxProps>(function Switch(props, ref) { return Check({ ...props, role: 'switch' }, ref); });

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'brand';
  solid?: boolean;
  size?: 'sm' | 'md';
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { tone = 'neutral', solid, size = 'md', className, ...props }, ref
) {
  return <span {...props} ref={ref} className={classes('sk-badge', `sk-badge--${tone}`, solid && 'sk-badge--solid', size === 'sm' && 'sk-badge--sm', className)} />;
});

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: 'info' | 'success' | 'warning' | 'danger' | 'ai';
  heading?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
}

/** Static by default. Choose role="status" or role="alert" for live outcomes. */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { tone = 'info', heading, actions, compact, children, className, ...props }, ref
) {
  return <div {...props} ref={ref} className={classes('sk-alert', `sk-alert--${tone}`, compact && 'sk-alert--compact', className)}>
    <div className="sk-alert__content">
      {heading && <strong className="sk-alert__title">{heading}</strong>}
      <div className="sk-alert__body">{children}</div>
      {actions && <div className="sk-alert__actions">{actions}</div>}
    </div>
  </div>;
});

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  heading: ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  description?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  href?: string;
  compact?: boolean;
}

export const Card = forwardRef<HTMLElement, CardProps>(function Card(
  { heading, headingLevel = 2, description, actions, footer, href, compact, children, className, ...props }, ref
) {
  const Heading = `h${headingLevel}` as const;
  const id = useId();
  return <article aria-labelledby={id} {...props} ref={ref} className={classes('sk-card', !!href && 'sk-card--interactive', compact && 'sk-card--compact', className)}>
    <div className="sk-card__header">
      <div className="sk-card__heading">
        <Heading id={id} className="sk-card__title">{href ? <a href={href} className="sk-card__link">{heading}</a> : heading}</Heading>
        {description && <p className="sk-card__description">{description}</p>}
      </div>
      {actions && <div className="sk-card__actions">{actions}</div>}
    </div>
    {children != null && <div className="sk-card__body">{children}</div>}
    {footer && <div className="sk-card__footer">{footer}</div>}
  </article>;
});

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  caption: ReactNode;
  density?: 'comfortable' | 'compact' | 'dense';
  striped?: boolean;
  bordered?: boolean;
  stickyHeader?: boolean;
}

/** Supply native thead and tbody children. The forwarded ref targets the table. */
export const Table = forwardRef<HTMLTableElement, TableProps>(function Table(
  { caption, density, striped, bordered, stickyHeader, children, ...props }, ref
) {
  const id = useId();
  return <div role="region" aria-labelledby={id} tabIndex={0} data-sk-density={density}
    className={classes('sk-table', striped && 'sk-table--striped', bordered && 'sk-table--bordered', stickyHeader && 'sk-table--sticky-head')}>
    <table {...props} ref={ref}>
      <caption id={id} className="sk-table__caption">{caption}</caption>
      {children}
    </table>
  </div>;
});

export interface SideNavItem {
  label: string;
  href: string;
  icon?: ReactNode;
  children?: readonly SideNavItem[];
}
export interface SideNavProps extends Omit<React.HTMLAttributes<HTMLElement>, 'children'> {
  label: string;
  items: readonly SideNavItem[];
  currentHref?: string;
  openItems?: readonly Omit<SideNavItem, 'children'>[];
  openItemsLabel?: string;
}

function containsPage(item: SideNavItem, current?: string): boolean {
  return item.href === current || !!item.children?.some(child => containsPage(child, current));
}

function Branch({ item, current }: { item: SideNavItem; current?: string }) {
  const id = useId();
  const active = item.href === current;
  const ancestor = !active && containsPage(item, current);
  const [expanded, setExpanded] = useState(active || ancestor);
  useEffect(() => {
    if (active || ancestor) setExpanded(true);
  }, [active, ancestor, current]);
  const link = <a className="sk-side-nav__item" href={item.href} aria-current={active ? 'page' : undefined}
    data-active-ancestor={ancestor ? '' : undefined}>
    {item.icon}<span className="sk-side-nav__label">{item.label}</span>
  </a>;
  if (!item.children?.length) return <li>{link}</li>;
  return <li>
    <div className="sk-side-nav__branch-row">
      {link}
      <button type="button" className="sk-side-nav__toggle" aria-expanded={expanded} aria-controls={id}
        aria-label={item.label + ' submenu'} onClick={() => setExpanded(!expanded)}>
        <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16"><path d="M3 5.5h10L8 11z" /></svg>
      </button>
    </div>
    <ul className="sk-side-nav__children" hidden={!expanded} id={id}>
      {item.children.map(child => <Branch item={child} key={child.href} current={current} />)}
    </ul>
  </li>;
}

export const SideNav = forwardRef<HTMLElement, SideNavProps>(function SideNav(
  { label, items, currentHref, openItems = [], openItemsLabel = 'Open items', className, ...props }, ref
) {
  const id = useId();
  const docs = openItems.filter(item => !items.some(page => containsPage(page, item.href)));
  return <nav {...props} ref={ref} aria-label={label} className={classes('sk-side-nav', className)}>
    <ul className="sk-side-nav__list">
      {items.map(item => <Branch key={item.href} item={item} current={currentHref} />)}
    </ul>
    {!!docs.length && <section className="sk-side-nav__open-items" aria-labelledby={id}>
      <h2 className="sk-side-nav__group-label" id={id}>{openItemsLabel}</h2>
      <ul className="sk-side-nav__list">
        {docs.map(doc => <Branch key={doc.href} item={doc} current={currentHref} />)}
      </ul>
    </section>}
  </nav>;
});

interface PanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  heading: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  size?: 'sm' | 'md' | 'lg';
}

export type DialogProps = PanelProps & Omit<React.DialogHTMLAttributes<HTMLDialogElement>, 'open'>;

/** Controlled modal. Native showModal provides focus containment and background inertness. */
export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(function Dialog(
  { open, onOpenChange, heading, footer, closeLabel = 'Close', size = 'md', children, className, onCancel, onClose, ...props }, ref
) {
  const element = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => element.current!, []);
  const id = useId();
  useEffect(() => {
    const dialog = element.current!;
    if (open && !dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, [open]);
  return <dialog {...props} ref={element} aria-labelledby={id} className={classes('sk-dialog', size !== 'md' && `sk-dialog--${size}`, className)}
    onCancel={event => {
      onCancel?.(event);
      if (!event.defaultPrevented) { event.preventDefault(); onOpenChange(false); }
    }}
    onClose={event => {
      if (event.currentTarget.open) return;
      onClose?.(event);
      if (open) onOpenChange(false);
    }}>
    <div className="sk-dialog__panel">
      <header className="sk-dialog__header">
        <h2 id={id} className="sk-dialog__title">{heading}</h2>
        <Button size="sm" variant="ghost" onClick={() => onOpenChange(false)}>{closeLabel}</Button>
      </header>
      <div className="sk-dialog__body">{children}</div>
      {footer && <footer className="sk-dialog__footer">{footer}</footer>}
    </div>
  </dialog>;
});

export type DrawerProps = PanelProps & React.HTMLAttributes<HTMLElement>;

/** Docked inspector. Focus may move to the rest of the page while the panel stays open. */
export const Drawer = forwardRef<HTMLElement, DrawerProps>(function Drawer(
  { open, onOpenChange, heading, footer, closeLabel = 'Close', size = 'md', children, className, onKeyDown, ...props }, ref
) {
  const element = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => element.current!, []);
  const id = useId();
  useEffect(() => {
    const drawer = element.current!;
    if (!open) return;
    const previous = drawer.ownerDocument.activeElement;
    drawer.focus();
    return () => {
      const current = drawer.ownerDocument.activeElement;
      if ((drawer.contains(current) || current === drawer.ownerDocument.body) && previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open]);
  return <aside {...props} ref={element} aria-labelledby={id} tabIndex={-1} hidden={!open} data-open={open ? '' : undefined}
    className={classes('sk-drawer', 'sk-drawer--inline', size !== 'md' && `sk-drawer--${size}`, className)}
    onKeyDown={event => {
      onKeyDown?.(event);
      if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); onOpenChange(false); }
    }}>
    <header className="sk-drawer__header">
      <h2 id={id} className="sk-drawer__title">{heading}</h2>
      <Button size="sm" variant="ghost" onClick={() => onOpenChange(false)}>{closeLabel}</Button>
    </header>
    <div className="sk-drawer__body">{children}</div>
    {footer && <footer className="sk-drawer__footer">{footer}</footer>}
  </aside>;
});
