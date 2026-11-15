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
