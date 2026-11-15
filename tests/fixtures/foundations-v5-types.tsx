import * as React from 'react';
import {Stack,Grid,Toolbar,ControlSizeProvider,ThemeScope,compileComponentTheme,FormLayout} from '@coffeehc/xui-react/layout';
import {Field,Input,SimpleSelect} from '@coffeehc/xui-react/forms';

const styles=compileComponentTheme('brand',[{component:'field',part:'label',style:{fontWeight:600}}]);
export const valid=<ThemeScope name="brand"><ControlSizeProvider size="sm">
  <Stack direction="horizontal" gap="content" wrap>
    <Grid minItemWidth="20rem"><Grid.Item span="full"><Input size={30} controlSize="lg"/></Grid.Item></Grid>
    <Toolbar controlSize="sm"><Toolbar.Group align="end" grow><SimpleSelect controlProps={{className:'picker'}}/></Toolbar.Group></Toolbar>
    <FormLayout orientation="horizontal"><Field.Root controlId="example"><Field.Label>Name</Field.Label><Field.Control><Input id="example"/></Field.Control><Field.Help>Help</Field.Help></Field.Root></FormLayout>
  </Stack>
</ControlSizeProvider><style>{styles}</style></ThemeScope>;
// @ts-expect-error Column count and auto-fit minimum are mutually exclusive.
const conflicting=<Grid columns={2} minItemWidth="20rem"/>;
// @ts-expect-error A component theme only targets its public parts.
compileComponentTheme('brand',[{component:'input',part:'label',style:{}}]);

import {Item, MetadataList} from '@coffeehc/xui-react/display';
export const record = <Item title="Order" description="Review" leading={<span/>} metadata={0} actions={<button>Open</button>} gap="text" align="end" wrap/>;
export const facts = <MetadataList orientation="vertical" gap="section" labelWidth="30%">
  <MetadataList.Entry label="Record">{record}</MetadataList.Entry>
</MetadataList>;
compileComponentTheme('records', [{component:'item',part:'actions',style:{gap:'var(--space-content-gap)'}},
  {component:'metadataList',part:'value',style:{color:'var(--foreground)'}}]);
// @ts-expect-error A read-only value isn't an Item part.
compileComponentTheme('records', [{component:'item',part:'value',style:{}}]);
// @ts-expect-error Read-only entry spacing is expressed with gap.
compileComponentTheme('records', [{component:'metadataList',part:'entry',size:'sm',style:{}}]);

compileComponentTheme('records', [
  {component:'dataTable',part:'cell',state:'selected',style:{fontWeight:600}},
  {component:'menu',part:'item',tone:'danger',state:'disabled',style:{opacity:0.5}},
  {component:'tabs',part:'tab',state:'selected',style:{textDecoration:'underline'}},
]);
// @ts-expect-error The popup itself has no item tone.
compileComponentTheme('records', [{component:'menu',part:'popup',tone:'danger',style:{}}]);
// @ts-expect-error The tab, not its list, owns the selection.
compileComponentTheme('records', [{component:'tabs',part:'list',state:'selected',style:{}}]);
