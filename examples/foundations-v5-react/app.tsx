import { ReportWorkbench } from './report-workbench';
import { ContentReview } from './content-review';
import { AssetWorkbench } from './asset-workbench';
import * as React from 'react';
import { ResourceDirectory } from './resource-directory';
import { NotificationRule } from './notification-rule';
import { ConfigWorkbench } from './config-workbench';
import { createRoot } from 'react-dom/client';
import { ControlSizeProvider, ThemeScope, compileComponentTheme, Stack, Grid, Toolbar, FormLayout, FormGrid, PageHeader, type ControlSize } from '@coffeehc/xui-react/layout';
import { Checkbox, Field, Input, SimpleSelect } from '@coffeehc/xui-react/forms';
import { InputGroup } from '@coffeehc/xui-react/forms';
import { Item } from '@coffeehc/xui-react/display';
import { Button } from '@coffeehc/xui-react/button';
import { SearchToolbar, QueryForm, QueryField } from '@coffeehc/xui-react/search-toolbar';
import { Sheet } from '@coffeehc/xui-react/sheet';
import { DateTimePicker } from '@coffeehc/xui-react/date-time';
import { bootstrapBrowserExample } from '../shared/bootstrap-browser';
import '@coffeehc/xui-theme/style.css';
bootstrapBrowserExample();
const componentCss = compileComponentTheme('research', [
    { component: 'button', part: 'root', variant: 'secondary', style: { borderRadius: 'var(--radius-lg)' } },
    { component: 'button', part: 'root', variant: 'secondary', state: 'hover', style: { color: 'var(--action-primary)' } },
    { component: 'field', part: 'label', style: { fontWeight: 'var(--font-weight-heading)' } },
    { component: 'field', part: 'label', size: 'sm', state: 'invalid', style: {color: 'var(--status-error-foreground)'} },
    { component: 'item', part: 'description', state: 'selected', style: {fontWeight: 'var(--font-weight-heading)'} },
    { component: 'select', part: 'control', style: { borderRadius: 'var(--radius-lg)' } },
]);
function App() {
    const [size, setSize] = React.useState<ControlSize>('sm'), [search, setSearch] = React.useState(''), [kind, setKind] = React.useState('all');
    const [draft, setDraft] = React.useState(''), [applied, setApplied] = React.useState(''), [requests, setRequests] = React.useState(0);
    const [open, setOpen] = React.useState(false), [name, setName] = React.useState('Research project'), [error, setError] = React.useState('');
    const [selected, setSelected] = React.useState(false);
    const trigger = React.useRef<HTMLButtonElement>(null);
    return <><style>{componentCss}</style><ThemeScope name="research">
    <Stack paddingInline="section" paddingBlock="section">
      <PageHeader title="Foundations"/>
      <Toolbar><Field label="Local control size"><SimpleSelect value={size} onChange={event => setSize(event.target.value as ControlSize)}><option value="sm">Small</option><option value="default">Default</option><option value="lg">Large</option></SimpleSelect></Field></Toolbar>
      <ControlSizeProvider size={size}>
        <SearchToolbar aria-label="Immediate filters" search={<Input aria-label="Search records" value={search} onChange={event => setSearch(event.target.value)}/>} filters={<Field label="Record type"><SimpleSelect value={kind} onChange={event => setKind(event.target.value)}><option value="all">All records</option><option value="task">Tasks</option></SimpleSelect></Field>} actions={<Toolbar.Group align="end"><Button variant="secondary">Inherit size</Button><Button size="lg">Explicit large</Button></Toolbar.Group>}/>
        <output aria-label="Active filters">{search} / {kind}</output>
        <QueryForm label="Manual query" fields={<QueryField label="Identifier" width="primary"><Input value={draft} onChange={event => setDraft(event.target.value)}/></QueryField>} actions={<Button type="submit">Apply query</Button>} summary={applied ? 'Applied ' + applied : undefined} onSubmit={event => { event.preventDefault(); setApplied(draft); setRequests(value => value + 1); }}/>
        <output aria-label="Read count">{requests}</output>
        <Grid minItemWidth="var(--layout-field-min)" gap="content">
          <InputGroup.Root><InputGroup.Addon>ID</InputGroup.Addon><Input aria-label="Grouped input" defaultValue="retained"/><InputGroup.Button>Copy</InputGroup.Button></InputGroup.Root>
          <DateTimePicker label="Planned time" value={null} onValueChange={() => { }}/>
        </Grid>
        <ThemeScope name="baseline"><Button variant="secondary">Baseline appearance</Button></ThemeScope>
        <Item title="Research project" description="Shared research workspace" align="start" selected={selected}
          leading={<Checkbox label="Select project" checked={selected} onChange={event => setSelected(event.target.checked)}/>} actions={
          <Button ref={trigger} variant="secondary" onClick={() => setOpen(true)}>Edit record</Button>
        }/>
        <Sheet.Root open={open} onOpenChange={setOpen}>
          <Sheet.Content finalFocus={trigger} aria-label="Record editor">
            <Sheet.Header><Sheet.Title>Edit record</Sheet.Title></Sheet.Header>
            <Sheet.Body><FormLayout orientation="horizontal"><FormGrid columns={1}>
              <Field.Root controlId="record-name" invalid={!!error}>
                <Field.Label>Record name</Field.Label>
                <Field.Control><Input id="record-name" value={name} onChange={event => { setName(event.target.value); setError(''); }}/></Field.Control>
                <Field.Help>A name for this record</Field.Help>
                <Field.Status tone="error">{error}</Field.Status>
              </Field.Root>
              <Field label="Editor category"><SimpleSelect defaultValue="draft"><option value="draft">Draft</option><option value="ready">Ready</option></SimpleSelect></Field>
            </FormGrid></FormLayout></Sheet.Body>
            <Sheet.Footer><Button onClick={() => setError('Save failed. Your draft is retained.')}>Save</Button></Sheet.Footer>
          </Sheet.Content>
        </Sheet.Root>
      </ControlSizeProvider>
    </Stack>
  </ThemeScope></>;
}
const params = new URLSearchParams(location.search);
const example = params.has('config') ? <ConfigWorkbench/> : params.has('assets') ? <AssetWorkbench/> : params.has('review') ? <ContentReview/> : params.has('report') ? <ReportWorkbench/> : params.has('directory') ? <ResourceDirectory/> : params.has('rule') ? <NotificationRule/> : <App/>;
createRoot(document.getElementById('root')!).render(example);
